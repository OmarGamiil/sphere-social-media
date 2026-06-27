import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import axios from '../services/api';
import PostCard from '../components/post/PostCard';
import UserList from '../components/common/UserList';
import { PostCardSkeleton } from '../components/common/Skeleton';
import { FiImage, FiSend, FiX, FiTrendingUp, FiUserPlus } from 'react-icons/fi';
import { Link } from 'react-router-dom';

const Home = () => {
  const { user } = useContext(AuthContext);
  const { addToast } = useToast();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [skip, setSkip] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  // Post Creator States
  const [newContent, setNewContent] = useState('');
  const [selectedImages, setSelectedImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [creatingPost, setCreatingPost] = useState(false);

  // Sidebar metrics
  const [trending, setTrending] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  const LIMIT = 5;

  // 1. Fetch initial feed posts and recommendations
  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const { data } = await axios.get(`/api/posts?limit=${LIMIT}&skip=0`);
        setPosts(data);
        setSkip(data.length);
        if (data.length < LIMIT) {
          setHasMore(false);
        }

        // Fetch recommendations recommendations
        const resTrend = await axios.get('/api/posts/trending');
        setTrending(resTrend.data);

        const resSug = await axios.get('/api/users/suggested');
        setSuggestions(resSug.data);
      } catch (err) {
        addToast('Error loading feed data', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [addToast]);

  // 2. Fetch more posts for infinite scrolling
  const fetchMorePosts = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const { data } = await axios.get(`/api/posts?limit=${LIMIT}&skip=${skip}`);
      if (data.length === 0) {
        setHasMore(false);
      } else {
        setPosts(prev => [...prev, ...data]);
        setSkip(prev => prev + data.length);
        if (data.length < LIMIT) {
          setHasMore(false);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  };

  const lastPostElementRef = useInfiniteScroll(fetchMorePosts, hasMore, loadingMore || loading);

  // 3. Image attachments helpers
  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files);
    const newImages = [...selectedImages];
    const newPreviews = [...imagePreviews];

    files.forEach((file) => {
      if (newImages.length >= 10) {
        addToast('You can attach a maximum of 10 images', 'warning');
        return;
      }
      newImages.push(file);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        newPreviews.push(reader.result);
        setImagePreviews([...newPreviews]); // Force re-render preview list
      };
      reader.readAsDataURL(file);
    });

    setSelectedImages(newImages);
  };

  const handleRemovePreview = (idx) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== idx));
    setImagePreviews(prev => prev.filter((_, i) => i !== idx));
  };

  // 4. Create post handler
  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newContent.trim() && selectedImages.length === 0) return;

    setCreatingPost(true);
    const formData = new FormData();
    formData.append('content', newContent);
    selectedImages.forEach((img) => {
      formData.append('images', img);
    });

    try {
      const { data } = await axios.post('/api/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Prepend to posts feed list and update index trackers
      setPosts(prev => [data, ...prev]);
      setSkip(prev => prev + 1);

      // Clean creator states creator
      setNewContent('');
      setSelectedImages([]);
      setImagePreviews([]);
      addToast('Post published successfully!', 'success');
      
      // Update trending tags
      const resTrend = await axios.get('/api/posts/trending');
      setTrending(resTrend.data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Error creating post', 'error');
    } finally {
      setCreatingPost(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    
    try {
      await axios.delete(`/api/posts/${postId}`);
      setPosts(prev => prev.filter(p => p._id !== postId));
      setSkip(prev => Math.max(0, prev - 1));
      addToast('Post removed successfully', 'success');
    } catch (err) {
      addToast('Could not delete post', 'error');
    }
  };

  return (
    <div className="flex-1 flex min-w-0">
      
      {/* Feed Column */}
      <main className="flex-1 min-w-0 border-r border-slate-200 dark:border-darkBg-border/40 pb-20 md:pb-6 max-w-2xl mx-auto xl:mx-0">
        
        {/* Sticky top feed heading */}
        <header className="sticky top-0 z-30 glass border-b border-slate-200/50 dark:border-darkBg-border/40 px-5 py-4">
          <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Home</h1>
        </header>

        <div className="p-5 space-y-6">
          
          {/* Post creation card widget */}
          {user && (
            <div className="bg-white dark:bg-darkBg-card border border-slate-200/80 dark:border-darkBg-border/60 p-5 rounded-2xl shadow-sm space-y-4">
              <div className="flex gap-3">
                <img
                  src={user.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
                  alt={user.fullName}
                  className="w-11 h-11 rounded-full object-cover border border-slate-100 dark:border-darkBg-border"
                />
                
                <div className="flex-1 min-w-0">
                  <textarea
                    placeholder="What is happening?!"
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    className="w-full bg-transparent border-0 resize-none focus:outline-none focus:ring-0 text-slate-800 dark:text-slate-100 text-[15px] placeholder-slate-400 min-h-[80px]"
                  />
                  
                  {/* File attach previews slider */}
                  {imagePreviews.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto py-2">
                      {imagePreviews.map((preview, idx) => (
                        <div key={idx} className="relative shrink-0 w-20 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-darkBg-border shadow-sm">
                          <img src={preview} alt="Attachment thumbnail" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemovePreview(idx)}
                            className="absolute top-1 right-1 p-0.5 bg-black/60 hover:bg-black text-white rounded-full transition-colors text-xs"
                          >
                            <FiX />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Creator control row */}
              <div className="flex items-center justify-between border-t border-slate-100 dark:border-darkBg-border/20 pt-3">
                <div className="flex items-center gap-1">
                  <label className="text-brand dark:text-brand-light p-2.5 rounded-xl hover:bg-indigo-50 dark:hover:bg-darkBg/60 transition-colors cursor-pointer text-lg">
                    <FiImage />
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  onClick={handleCreatePost}
                  disabled={creatingPost || (!newContent.trim() && selectedImages.length === 0)}
                  className="bg-brand hover:bg-brand-dark disabled:opacity-40 disabled:hover:bg-brand text-white font-bold px-5 py-2 rounded-xl transition-all shadow-sm flex items-center gap-2 text-sm select-none"
                >
                  {creatingPost ? 'Uploading...' : 'Post'}
                  <FiSend />
                </button>
              </div>
            </div>
          )}

          {/* Posts Feed Area */}
          <div className="space-y-5">
            {loading ? (
              // Skeletal loaders on loading loading
              Array(LIMIT).fill(0).map((_, i) => <PostCardSkeleton key={i} />)
            ) : posts.length === 0 ? (
              <div className="text-center p-12 bg-white dark:bg-darkBg-card border border-slate-200/50 dark:border-darkBg-border/40 rounded-2xl">
                <p className="text-slate-400 text-sm">No posts to display in feed. Start following users!</p>
              </div>
            ) : (
              posts.map((post, idx) => {
                // If it is the last item, attach intersection observer ref
                if (posts.length === idx + 1) {
                  return (
                    <div ref={lastPostElementRef} key={post._id}>
                      <PostCard post={post} onDelete={handleDeletePost} />
                    </div>
                  );
                }
                return <PostCard key={post._id} post={post} onDelete={handleDeletePost} />;
              })
            )}

            {/* Pagination loading spinner indicator */}
            {loadingMore && (
              <div className="flex justify-center items-center py-4">
                <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>

        </div>
      </main>

      {/* Right Column - Recommendations & Hashtags panel */}
      <aside className="hidden xl:flex flex-col w-80 shrink-0 p-6 space-y-6">
        
        {/* Trending Hashtags panel */}
        <section className="bg-white dark:bg-darkBg-card border border-slate-200/60 dark:border-darkBg-border/50 p-5 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 mb-4 font-bold text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-darkBg-border/20 pb-2">
            <FiTrendingUp className="text-brand text-lg" />
            <h3 className="text-sm uppercase tracking-wider">Trending tags</h3>
          </div>
          
          <div className="space-y-3">
            {trending.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-darkBg-textMuted text-center">No hashtags trending.</p>
            ) : (
              trending.map((trend) => (
                <div key={trend.tag} className="flex justify-between items-center text-xs">
                  <Link 
                    to={`/search?q=${encodeURIComponent(trend.tag)}`} 
                    className="font-bold text-slate-700 dark:text-slate-200 hover:text-brand dark:hover:text-brand-light transition-colors"
                  >
                    {trend.tag}
                  </Link>
                  <span className="text-slate-400 dark:text-darkBg-textMuted font-medium">{trend.count} posts</span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Suggested Followers card */}
        <section className="bg-white dark:bg-darkBg-card border border-slate-200/60 dark:border-darkBg-border/50 p-5 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 mb-4 font-bold text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-darkBg-border/20 pb-2">
            <FiUserPlus className="text-brand text-lg" />
            <h3 className="text-sm uppercase tracking-wider text-slate-800 dark:text-slate-100">Who to follow</h3>
          </div>

          {suggestions.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-darkBg-textMuted text-center">No recommendations.</p>
          ) : (
            <UserList 
              users={suggestions} 
              onFollowChange={(userId, followed) => {
                // If followed, filter out from suggested listing to keep sidebar fresh
                if (followed) {
                  setSuggestions(prev => prev.filter(u => u._id !== userId));
                }
              }}
            />
          )}
        </section>

      </aside>

    </div>
  );
};

export default Home;
