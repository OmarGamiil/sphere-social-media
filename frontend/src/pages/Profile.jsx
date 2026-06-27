import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import axios from '../services/api';
import PostCard from '../components/post/PostCard';
import UserList from '../components/common/UserList';
import { ProfileSkeleton, PostCardSkeleton } from '../components/common/Skeleton';
import { 
  FiEdit3, 
  FiMail, 
  FiImage, 
  FiX, 
  FiCamera,
  FiGrid,
  FiBookmark,
  FiUser
} from 'react-icons/fi';

const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, updateUser } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const { addToast } = useToast();

  const [profileUser, setProfileUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [postsLoading, setPostsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts'); // 'posts' or 'saved'

  // Edit Profile States
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ fullName: '', bio: '' });
  const [editAvatar, setEditAvatar] = useState(null);
  const [editCover, setEditCover] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [coverPreview, setCoverPreview] = useState('');
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Social Connections Modal States
  const [connectionsModal, setConnectionsModal] = useState(null); // 'followers' or 'following' or null

  const isOwner = currentUser?.username === username?.toLowerCase();
  const isFollowing = currentUser?.following?.includes(profileUser?._id);

  // 1. Fetch profile user & user posts
  const fetchProfileData = async () => {
    setLoading(true);
    setPostsLoading(true);
    try {
      // Fetch user profile info
      const resUser = await axios.get(`/api/users/profile/${username}`);
      setProfileUser(resUser.data);
      
      setEditForm({
        fullName: resUser.data.fullName,
        bio: resUser.data.bio || ''
      });

      // Fetch user posts
      const resPosts = await axios.get(`/api/posts/user/${username}`);
      setPosts(resPosts.data);
      
      // If owner, fetch bookmarked posts
      if (currentUser?.username === username.toLowerCase()) {
        const resSaved = await axios.get('/api/posts/saved');
        setSavedPosts(resSaved.data);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'User not found', 'error');
      navigate('/');
    } finally {
      setLoading(false);
      setPostsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [username, username === currentUser?.username]);

  // 2. Follow handler
  const handleFollowToggle = async () => {
    try {
      // Optimistic update local profile stats
      const wasFollowing = isFollowing;
      let updatedFollowers;
      if (wasFollowing) {
        updatedFollowers = profileUser.followers.filter(u => u._id !== currentUser._id);
        currentUser.following = currentUser.following.filter(id => id !== profileUser._id);
      } else {
        updatedFollowers = [...profileUser.followers, currentUser];
        currentUser.following = [...(currentUser.following || []), profileUser._id];
      }
      setProfileUser({ ...profileUser, followers: updatedFollowers });
      updateUser({ ...currentUser });

      await axios.post(`/api/users/follow/${profileUser._id}`);

      if (socket && !wasFollowing) {
        socket.emit('new_notification', {
          sender: currentUser._id,
          receiver: profileUser._id,
          type: 'follow',
          post: null
        });
      }

      addToast(wasFollowing ? 'Unfollowed user' : 'Following user', 'success');
    } catch (err) {
      addToast('Error performing follow action', 'error');
    }
  };

  // 3. Image edits pre-uploader helpers
  const handleImageChange = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      if (type === 'avatar') {
        setEditAvatar(file);
        reader.onloadend = () => setAvatarPreview(reader.result);
      } else {
        setEditCover(file);
        reader.onloadend = () => setCoverPreview(reader.result);
      }
      reader.readAsDataURL(file);
    }
  };

  // 4. Update Profile submit handler
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!editForm.fullName.trim()) return;

    setUpdatingProfile(true);
    const formData = new FormData();
    formData.append('fullName', editForm.fullName);
    formData.append('bio', editForm.bio);
    if (editAvatar) formData.append('profilePic', editAvatar);
    if (editCover) formData.append('coverPhoto', editCover);

    try {
      const { data } = await axios.put('/api/users/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Update contexts
      updateUser(data);
      setProfileUser(data);
      setIsEditing(false);
      setEditAvatar(null);
      setEditCover(null);
      setAvatarPreview('');
      setCoverPreview('');
      addToast('Profile updated successfully!', 'success');
      
      // Reload page data
      fetchProfileData();
    } catch (err) {
      addToast('Error updating profile information', 'error');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handlePostDelete = (postId) => {
    if (!window.confirm('Delete this post permanently?')) return;
    axios.delete(`/api/posts/${postId}`)
      .then(() => {
        setPosts(prev => prev.filter(p => p._id !== postId));
        addToast('Post removed', 'success');
      })
      .catch(() => addToast('Could not delete post', 'error'));
  };

  return (
    <div className="flex-1 max-w-2xl mx-auto pb-20 md:pb-6 bg-slate-50 dark:bg-darkBg min-h-screen">
      
      {/* Sticky Profile header */}
      <header className="sticky top-0 z-30 glass border-b border-slate-200/50 dark:border-darkBg-border/40 px-5 py-3">
        <h1 className="text-lg font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <FiUser className="text-brand shrink-0" />
          <span>{profileUser?.fullName || 'Profile'}</span>
        </h1>
        <p className="text-[10px] text-slate-400 dark:text-darkBg-textMuted font-bold">
          {posts.length} {posts.length === 1 ? 'post' : 'posts'}
        </p>
      </header>

      {loading ? (
        <div className="p-5"><ProfileSkeleton /></div>
      ) : (
        <div className="space-y-6">
          
          {/* Cover & Avatar Header display */}
          <div className="relative">
            <div className="h-44 sm:h-52 w-full bg-slate-200 dark:bg-darkBg-card overflow-hidden">
              {profileUser.coverPhoto ? (
                <img src={profileUser.coverPhoto} alt="Cover" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-brand/60 to-rose-400/60" />
              )}
            </div>
            
            {/* Avatar positioning */}
            <div className="absolute -bottom-14 left-6 border-4 border-slate-50 dark:border-darkBg w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden shadow bg-white dark:bg-darkBg-card">
              <img
                src={profileUser.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'}
                alt={profileUser.fullName}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* User Operations actions panel */}
          <div className="px-6 flex justify-end gap-3 select-none">
            {isOwner ? (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl border border-slate-200 dark:border-darkBg-border/80 bg-white hover:bg-slate-50 dark:bg-darkBg-card dark:text-slate-200 dark:hover:bg-darkBg transition-all shadow-sm"
              >
                <FiEdit3 />
                <span>Edit Profile</span>
              </button>
            ) : (
              <>
                {/* DM Message button */}
                <Link
                  to={`/messages?userId=${profileUser._id}`}
                  className="flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl border border-slate-200 dark:border-darkBg-border/80 bg-white hover:bg-slate-50 dark:bg-darkBg-card dark:text-slate-200 dark:hover:bg-darkBg transition-all shadow-sm"
                >
                  <FiMail />
                  <span>Message</span>
                </Link>
                
                {/* Toggle follow status */}
                <button
                  onClick={handleFollowToggle}
                  className={`text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-sm ${
                    isFollowing
                      ? 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-darkBg-card dark:text-slate-200 dark:border-darkBg-border/80 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-950/20'
                      : 'bg-brand hover:bg-brand-dark text-white'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              </>
            )}
          </div>

          {/* User Details details */}
          <div className="px-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">{profileUser.fullName}</h2>
              <p className="text-xs text-slate-400 dark:text-darkBg-textMuted font-medium">@{profileUser.username}</p>
            </div>
            
            {profileUser.bio && (
              <p className="text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed font-medium break-all">{profileUser.bio}</p>
            )}

            {/* Metrics stats row */}
            <div className="flex gap-6 text-sm font-semibold select-none">
              <button 
                onClick={() => profileUser.followers.length > 0 && setConnectionsModal('followers')}
                className="hover:underline cursor-pointer flex gap-1 items-baseline"
              >
                <span className="font-extrabold text-slate-800 dark:text-slate-100">{profileUser.followers?.length || 0}</span>
                <span className="text-slate-400 dark:text-darkBg-textMuted font-medium">Followers</span>
              </button>
              <button 
                onClick={() => profileUser.following.length > 0 && setConnectionsModal('following')}
                className="hover:underline cursor-pointer flex gap-1 items-baseline"
              >
                <span className="font-extrabold text-slate-800 dark:text-slate-100">{profileUser.following?.length || 0}</span>
                <span className="text-slate-400 dark:text-darkBg-textMuted font-medium">Following</span>
              </button>
            </div>
          </div>

          {/* Tabs navigators */}
          <div className="border-b border-slate-200/60 dark:border-darkBg-border/40 flex justify-around select-none">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex items-center gap-2 py-3.5 border-b-2 font-bold text-sm flex-1 justify-center transition-all ${
                activeTab === 'posts'
                  ? 'border-brand text-brand dark:text-brand-light dark:border-brand-light'
                  : 'border-transparent text-slate-400 dark:text-darkBg-textMuted hover:text-slate-600'
              }`}
            >
              <FiGrid />
              <span>Posts</span>
            </button>
            {isOwner && (
              <button
                onClick={() => setActiveTab('saved')}
                className={`flex items-center gap-2 py-3.5 border-b-2 font-bold text-sm flex-1 justify-center transition-all ${
                  activeTab === 'saved'
                    ? 'border-brand text-brand dark:text-brand-light dark:border-brand-light'
                    : 'border-transparent text-slate-400 dark:text-darkBg-textMuted hover:text-slate-600'
                }`}
              >
                <FiBookmark />
                <span>Saved</span>
              </button>
            )}
          </div>

          {/* Posts lists tab content */}
          <div className="px-5 pb-10">
            {postsLoading ? (
              <div className="space-y-4"><PostCardSkeleton /></div>
            ) : activeTab === 'posts' ? (
              posts.length === 0 ? (
                <div className="text-center p-8 bg-white dark:bg-darkBg-card border border-slate-200/50 dark:border-darkBg-border/40 rounded-2xl">
                  <p className="text-slate-400 text-sm">No posts published yet.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {posts.map(p => <PostCard key={p._id} post={p} onDelete={handlePostDelete} />)}
                </div>
              )
            ) : (
              savedPosts.length === 0 ? (
                <div className="text-center p-8 bg-white dark:bg-darkBg-card border border-slate-200/50 dark:border-darkBg-border/40 rounded-2xl">
                  <p className="text-slate-400 text-sm">No saved posts bookmarked yet.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {savedPosts.map(p => <PostCard key={p._id} post={p} onDelete={handlePostDelete} />)}
                </div>
              )
            )}
          </div>

        </div>
      )}

      {/* Connection followers/following lists modal overlays */}
      {connectionsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-darkBg-card border border-slate-200/80 dark:border-darkBg-border/60 w-full max-w-md rounded-3xl shadow-xl flex flex-col max-h-[500px]">
            <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-darkBg-border/20">
              <h3 className="font-extrabold capitalize text-slate-800 dark:text-slate-100">{connectionsModal}</h3>
              <button 
                onClick={() => setConnectionsModal(null)} 
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg transition-colors"
              >
                <FiX />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <UserList 
                users={connectionsModal === 'followers' ? profileUser.followers : profileUser.following} 
                onFollowChange={() => {
                  // Reload profile data to sync connections list count
                  fetchProfileData();
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile overlay modal form */}
      {isEditing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form 
            onSubmit={handleUpdateProfile} 
            className="bg-white dark:bg-darkBg-card border border-slate-200/80 dark:border-darkBg-border/60 w-full max-w-lg rounded-3xl shadow-xl flex flex-col overflow-hidden"
          >
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-darkBg-border/20">
              <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg">Edit Profile</h3>
              <button 
                type="button" 
                onClick={() => setIsEditing(false)} 
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg transition-colors"
              >
                <FiX />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Cover editor selector */}
              <div className="relative h-32 w-full bg-slate-200 dark:bg-darkBg/50 overflow-hidden rounded-2xl border border-slate-200 dark:border-darkBg-border flex items-center justify-center">
                <img 
                  src={coverPreview || profileUser.coverPhoto || ''} 
                  alt="" 
                  className="w-full h-full object-cover opacity-60 absolute inset-0"
                />
                <label className="bg-black/60 hover:bg-black/75 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors z-10 select-none">
                  <FiCamera />
                  <span>Choose Cover</span>
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => handleImageChange(e, 'cover')} 
                    className="hidden" 
                  />
                </label>
              </div>

              {/* Avatar editor selector */}
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-slate-100 dark:border-darkBg-border flex items-center justify-center shadow bg-white dark:bg-darkBg/50 shrink-0">
                  <img 
                    src={avatarPreview || profileUser.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} 
                    alt="" 
                    className="w-full h-full object-cover opacity-60 absolute inset-0"
                  />
                  <label className="text-white bg-black/60 p-2 rounded-full cursor-pointer hover:bg-black/75 transition-colors z-10">
                    <FiCamera className="text-sm" />
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => handleImageChange(e, 'avatar')} 
                      className="hidden" 
                    />
                  </label>
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Avatar Photo</h4>
                  <p className="text-[11px] text-slate-400 dark:text-darkBg-textMuted">Max size 5MB. Square ratio recommended.</p>
                </div>
              </div>

              {/* Full Name input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-darkBg border border-slate-200 dark:border-darkBg-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand text-slate-800 dark:text-slate-100"
                  required
                />
              </div>

              {/* Bio input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Biography</label>
                <textarea
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-darkBg border border-slate-200 dark:border-darkBg-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-brand text-slate-800 dark:text-slate-100 resize-none min-h-[80px]"
                  placeholder="Tell us about yourself..."
                />
              </div>

            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-darkBg/20 border-t border-slate-100 dark:border-darkBg-border/20 flex justify-end gap-3 select-none">
              <button 
                type="button" 
                onClick={() => setIsEditing(false)} 
                className="text-xs font-bold px-4 py-2.5 rounded-xl border border-slate-200 dark:border-darkBg-border text-slate-500 dark:text-darkBg-textMuted hover:bg-slate-100 dark:hover:bg-darkBg-card transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={updatingProfile}
                className="bg-brand hover:bg-brand-dark text-white text-xs font-bold px-5 py-2.5 rounded-xl disabled:opacity-40 transition-colors shadow-sm"
              >
                {updatingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};

export default Profile;
