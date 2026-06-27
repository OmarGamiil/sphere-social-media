import React, { useState, useContext, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import axios from '../../services/api';
import { 
  FiHeart, 
  FiMessageCircle, 
  FiRepeat, 
  FiBookmark, 
  FiTrash2, 
  FiChevronLeft, 
  FiChevronRight, 
  FiSend,
  FiFlag,
  FiCornerDownRight
} from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';

const PostCard = ({ post: initialPost, onDelete }) => {
  const { user } = useContext(AuthContext);
  const { socket } = useContext(SocketContext);
  const { addToast } = useToast();

  const [post, setPost] = useState(initialPost);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [replyTarget, setReplyTarget] = useState(null); // comment object to reply to
  const [replyContent, setReplyContent] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const isLiked = post.likes.some(id => (typeof id === 'object' ? id._id.toString() : id.toString()) === user?._id.toString());
  const isSaved = user?.savedPosts?.some(id => id.toString() === post._id.toString());
  const isReposted = post.reposts?.some(id => id.toString() === user?._id.toString());
  const isOwner = post.user?._id?.toString() === user?._id?.toString();

  useEffect(() => {
    setPost(initialPost);
  }, [initialPost]);

  // Realtime Socket Syncing for Likes and Comments count
  useEffect(() => {
    if (!socket) return;

    const handleLikeSync = ({ postId, likes }) => {
      if (postId === post._id) {
        setPost(prev => ({ ...prev, likes }));
      }
    };

    const handleCommentSync = ({ postId, commentsCount, comment }) => {
      if (postId === post._id) {
        setPost(prev => ({ ...prev, commentsCount }));
        if (showComments && comment) {
          setComments(prev => [...prev, comment]);
        }
      }
    };

    socket.on('post_liked_sync', handleLikeSync);
    socket.on('post_commented_sync', handleCommentSync);

    return () => {
      socket.off('post_liked_sync', handleLikeSync);
      socket.off('post_commented_sync', handleCommentSync);
    };
  }, [socket, post._id, showComments]);

  // Fetch comments when comments section toggled
  const handleToggleComments = async () => {
    if (!showComments) {
      try {
        const { data } = await axios.get(`/api/comments/post/${post._id}`);
        setComments(data);
      } catch (err) {
        console.error(err);
      }
    }
    setShowComments(!showComments);
  };

  const handleLike = async () => {
    try {
      // Optimistic update
      const updatedLikes = isLiked
        ? post.likes.filter(id => (typeof id === 'object' ? id._id.toString() : id.toString()) !== user._id.toString())
        : [...post.likes, user._id];
      
      setPost(prev => ({ ...prev, likes: updatedLikes }));

      const { data } = await axios.post(`/api/posts/like/${post._id}`);
      
      // Emit socket event for real-time synchronization
      if (socket) {
        socket.emit('like_post', { postId: post._id, likes: data.likes, userId: user._id });
        
        // Trigger alert notify if liking someone else's post
        if (!isLiked && post.user._id.toString() !== user._id.toString()) {
          socket.emit('new_notification', {
            sender: user._id,
            receiver: post.user._id,
            type: 'like',
            post: post._id
          });
        }
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Error updating like', 'error');
    }
  };

  const handleRepost = async () => {
    try {
      const { data } = await axios.post(`/api/posts/repost/${post._id}`);
      setPost(prev => ({ 
        ...prev, 
        reposts: data.reposts,
        sharesCount: data.sharesCount
      }));
      addToast(isReposted ? 'Repost removed' : 'Reposted successfully', 'success');

      if (socket && !isReposted && post.user._id.toString() !== user._id.toString()) {
        socket.emit('new_notification', {
          sender: user._id,
          receiver: post.user._id,
          type: 'repost',
          post: post._id
        });
      }
    } catch (err) {
      addToast('Error sharing post', 'error');
    }
  };

  const handleSave = async () => {
    try {
      await axios.post(`/api/posts/save/${post._id}`);
      // Toggle saved state locally on user context
      if (isSaved) {
        user.savedPosts = user.savedPosts.filter(id => id.toString() !== post._id.toString());
      } else {
        user.savedPosts = [...(user.savedPosts || []), post._id];
      }
      addToast(isSaved ? 'Bookmark removed' : 'Post saved to bookmarks', 'success');
      setPost(prev => ({ ...prev })); // Force re-render
    } catch (err) {
      addToast('Error saving post', 'error');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const { data } = await axios.post(`/api/comments/${post._id}`, { content: newComment });
      setComments(prev => [...prev, data]);
      setPost(prev => ({ ...prev, commentsCount: prev.commentsCount + 1 }));
      setNewComment('');

      if (socket) {
        socket.emit('comment_post', { postId: post._id, commentsCount: post.commentsCount + 1, comment: data });
        if (post.user._id.toString() !== user._id.toString()) {
          socket.emit('new_notification', {
            sender: user._id,
            receiver: post.user._id,
            type: 'comment',
            post: post._id,
            comment: data._id
          });
        }
      }
      addToast('Comment added', 'success');
    } catch (err) {
      addToast('Could not submit comment', 'error');
    }
  };

  const handleAddReply = async (e, commentId) => {
    e.preventDefault();
    if (!replyContent.trim()) return;

    try {
      const { data } = await axios.post(`/api/comments/reply/${commentId}`, { content: replyContent });
      setComments(prev => 
        prev.map(c => c._id === commentId ? { ...c, replies: [...c.replies, data] } : c)
      );
      setReplyContent('');
      setReplyTarget(null);

      if (socket && replyTarget.user._id.toString() !== user._id.toString()) {
        socket.emit('new_notification', {
          sender: user._id,
          receiver: replyTarget.user._id,
          type: 'reply',
          post: post._id,
          comment: commentId
        });
      }
      addToast('Reply sent', 'success');
    } catch (err) {
      addToast('Could not post reply', 'error');
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;

    try {
      await axios.post(`/api/posts/report/${post._id}`, { reason: reportReason });
      setReporting(false);
      setReportReason('');
      addToast('Post reported to administrators', 'success');
    } catch (err) {
      addToast('Error submitting report', 'error');
    }
  };

  const nextImage = () => {
    setCurrentImageIndex(prev => (prev === post.images.length - 1 ? 0 : prev + 1));
  };

  const prevImage = () => {
    setCurrentImageIndex(prev => (prev === 0 ? post.images.length - 1 : prev - 1));
  };

  // Helper to highlight hashtags and links
  const renderContent = (text) => {
    if (!text) return '';
    const parts = text.split(/(\s+)/);
    return parts.map((part, i) => {
      if (part.startsWith('#')) {
        return <Link key={i} to={`/search?q=${encodeURIComponent(part)}`} className="text-brand dark:text-brand-light hover:underline font-medium">{part}</Link>;
      }
      return part;
    });
  };

  const timeAgo = post.createdAt ? formatDistanceToNow(new Date(post.createdAt)) : '';

  return (
    <article className="bg-white dark:bg-darkBg-card border border-slate-200 dark:border-darkBg-border/60 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300">
      
      {/* Post Header Card */}
      <div className="p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to={`/profile/${post.user?.username}`}>
            <img
              src={post.user?.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
              alt={post.user?.fullName}
              className="w-11 h-11 rounded-full object-cover border border-slate-100 dark:border-darkBg-border"
            />
          </Link>
          <div>
            <Link to={`/profile/${post.user?.username}`} className="font-bold text-slate-800 dark:text-slate-100 hover:text-brand dark:hover:text-brand-light transition-colors text-base flex items-center gap-1.5">
              {post.user?.fullName}
              {post.user?.isAdmin && <span className="bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-bold px-1.5 py-0.5 rounded-full">Staff</span>}
            </Link>
            <p className="text-xs text-slate-400 dark:text-darkBg-textMuted flex items-center gap-2">
              <span>@{post.user?.username}</span>
              <span>•</span>
              <span>{timeAgo} ago</span>
            </p>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setReporting(!reporting)}
            className="text-slate-400 hover:text-amber-500 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-darkBg/30 transition-colors"
            title="Report Post"
          >
            <FiFlag />
          </button>
          
          {(isOwner || user?.isAdmin) && (
            <button
              onClick={() => onDelete(post._id)}
              className="text-slate-400 hover:text-rose-500 p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
              title="Delete Post"
            >
              <FiTrash2 />
            </button>
          )}
        </div>
      </div>

      {/* Reporting dialog pane */}
      {reporting && (
        <form onSubmit={handleReport} className="mx-5 mb-4 p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/30 flex gap-2 items-center">
          <input
            type="text"
            placeholder="Reason for flagging..."
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            className="flex-1 text-sm bg-white dark:bg-darkBg border border-slate-200 dark:border-darkBg-border/80 px-3 py-2 rounded-lg focus:outline-none focus:border-amber-400 text-slate-800 dark:text-slate-100"
            required
          />
          <button type="submit" className="bg-amber-500 text-white text-xs px-3 py-2 rounded-lg font-bold hover:bg-amber-600 transition-colors">Flag</button>
          <button type="button" onClick={() => setReporting(false)} className="text-xs text-slate-400 dark:text-darkBg-textMuted hover:text-slate-600 px-2 py-1">Cancel</button>
        </form>
      )}

      {/* Post Text Description */}
      {post.content && (
        <div className="px-5 pb-3 text-[15px] leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
          {renderContent(post.content)}
        </div>
      )}

      {/* Post Image Media Slider Carousel */}
      {post.images && post.images.length > 0 && (
        <div className="relative border-y border-slate-100 dark:border-darkBg-border/30 bg-slate-50 dark:bg-darkBg/20 flex items-center justify-center overflow-hidden max-h-[500px]">
          <img
            src={post.images[currentImageIndex]}
            alt={`Post media slider ${currentImageIndex}`}
            className="w-full h-auto object-cover max-h-[500px] select-none"
          />

          {/* Carousel Left/Right controls */}
          {post.images.length > 1 && (
            <>
              <button
                onClick={prevImage}
                className="absolute left-3 p-1.5 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors"
              >
                <FiChevronLeft className="text-xl" />
              </button>
              <button
                onClick={nextImage}
                className="absolute right-3 p-1.5 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors"
              >
                <FiChevronRight className="text-xl" />
              </button>
              {/* Dots indicators indicators */}
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5">
                {post.images.map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-2 h-2 rounded-full transition-all ${
                      idx === currentImageIndex ? 'bg-white scale-110' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Interactive Action buttons Bar */}
      <div className="px-5 py-3 border-t border-slate-100 dark:border-darkBg-border/20 flex justify-between text-slate-500 dark:text-darkBg-textMuted text-sm font-semibold select-none">
        
        {/* Like trigger button */}
        <button
          onClick={handleLike}
          className={`flex items-center gap-2 group transition-colors ${
            isLiked ? 'text-rose-500' : 'hover:text-rose-500'
          }`}
        >
          <span className={`p-2 rounded-lg group-hover:bg-rose-50 dark:group-hover:bg-rose-950/20 transition-all ${isLiked ? 'fill-rose-500 scale-110' : ''}`}>
            <FiHeart className="text-lg" />
          </span>
          <span>{post.likes?.length || 0}</span>
        </button>

        {/* Toggle Comments comments */}
        <button
          onClick={handleToggleComments}
          className={`flex items-center gap-2 group hover:text-brand dark:hover:text-brand-light transition-colors ${
            showComments ? 'text-brand dark:text-brand-light' : ''
          }`}
        >
          <span className="p-2 rounded-lg group-hover:bg-indigo-50 dark:group-hover:bg-darkBg-card transition-all">
            <FiMessageCircle className="text-lg" />
          </span>
          <span>{post.commentsCount || 0}</span>
        </button>

        {/* Repost button */}
        <button
          onClick={handleRepost}
          className={`flex items-center gap-2 group transition-colors ${
            isReposted ? 'text-emerald-500' : 'hover:text-emerald-500'
          }`}
        >
          <span className={`p-2 rounded-lg group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/20 transition-all ${isReposted ? 'scale-110' : ''}`}>
            <FiRepeat className="text-lg" />
          </span>
          <span>{post.sharesCount || 0}</span>
        </button>

        {/* Saved bookmarks toggle */}
        <button
          onClick={handleSave}
          className={`flex items-center gap-2 group transition-colors ${
            isSaved ? 'text-amber-500' : 'hover:text-amber-500'
          }`}
        >
          <span className={`p-2 rounded-lg group-hover:bg-amber-50 dark:group-hover:bg-amber-950/20 transition-all ${isSaved ? 'fill-amber-500 scale-110' : ''}`}>
            <FiBookmark className="text-lg" />
          </span>
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      {/* Collapsed comments thread section */}
      {showComments && (
        <div className="border-t border-slate-100 dark:border-darkBg-border/20 p-5 bg-slate-50/50 dark:bg-darkBg/10 rounded-b-2xl space-y-4">
          
          {/* New Comment Submission input */}
          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="flex-1 bg-white dark:bg-darkBg border border-slate-200 dark:border-darkBg-border/80 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:border-brand text-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={!newComment.trim()}
              className="bg-brand hover:bg-brand-dark text-white p-2.5 rounded-xl disabled:opacity-40 disabled:hover:bg-brand transition-colors text-lg"
            >
              <FiSend />
            </button>
          </form>

          {/* Comments List render */}
          <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
            {comments.length === 0 ? (
              <p className="text-center text-slate-400 text-xs py-4">No comments yet. Start the conversation!</p>
            ) : (
              comments.map((comment) => (
                <div key={comment._id} className="space-y-2 border-b border-slate-100 dark:border-darkBg-border/20 pb-3 last:border-b-0">
                  <div className="flex gap-2">
                    <Link to={`/profile/${comment.user?.username}`}>
                      <img
                        src={comment.user?.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
                        alt={comment.user?.fullName}
                        className="w-8 h-8 rounded-full object-cover border border-slate-100 dark:border-darkBg-border"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="bg-white dark:bg-darkBg px-3 py-2 rounded-2xl border border-slate-100 dark:border-darkBg-border/40">
                        <Link to={`/profile/${comment.user?.username}`} className="font-bold text-xs text-slate-800 dark:text-slate-100 hover:text-brand">{comment.user?.fullName}</Link>
                        <p className="text-sm text-slate-700 dark:text-slate-200 mt-0.5">{comment.content}</p>
                      </div>
                      
                      {/* Comments Interaction footer */}
                      <div className="flex items-center gap-4 mt-1 text-[11px] text-slate-400 dark:text-darkBg-textMuted px-2">
                        <span>{formatDistanceToNow(new Date(comment.createdAt))} ago</span>
                        <button 
                          onClick={() => setReplyTarget(comment)} 
                          className="hover:text-brand font-bold transition-colors"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Render Subdocument replies list */}
                  {comment.replies && comment.replies.map((reply) => (
                    <div key={reply._id} className="flex gap-2 ml-8 pl-2 border-l border-slate-200 dark:border-darkBg-border/50 py-1">
                      <FiCornerDownRight className="text-slate-400 shrink-0 mt-2 text-sm" />
                      <Link to={`/profile/${reply.user?.username}`}>
                        <img
                          src={reply.user?.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'}
                          alt={reply.user?.fullName}
                          className="w-7 h-7 rounded-full object-cover border border-slate-100 dark:border-darkBg-border"
                        />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="bg-white dark:bg-darkBg px-3 py-1.5 rounded-2xl border border-slate-100 dark:border-darkBg-border/40">
                          <Link to={`/profile/${reply.user?.username}`} className="font-bold text-[11px] text-slate-800 dark:text-slate-100 hover:text-brand">{reply.user?.fullName}</Link>
                          <p className="text-xs text-slate-700 dark:text-slate-200 mt-0.5">{reply.content}</p>
                        </div>
                        <div className="text-[10px] text-slate-400 dark:text-darkBg-textMuted px-2 mt-0.5">
                          {formatDistanceToNow(new Date(reply.createdAt))} ago
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {/* Nested Inline Reply box */}
                  {replyTarget && replyTarget._id === comment._id && (
                    <form 
                      onSubmit={(e) => handleAddReply(e, comment._id)}
                      className="flex gap-2 ml-8 pt-1"
                    >
                      <input
                        type="text"
                        placeholder={`Reply to ${comment.user?.fullName}...`}
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        className="flex-1 bg-white dark:bg-darkBg border border-slate-200 dark:border-darkBg-border/80 px-3 py-1.5 rounded-xl text-xs focus:outline-none focus:border-brand text-slate-800 dark:text-slate-100"
                        autoFocus
                      />
                      <button
                        type="submit"
                        disabled={!replyContent.trim()}
                        className="bg-brand hover:bg-brand-dark text-white px-3 rounded-xl disabled:opacity-40 text-xs font-bold transition-colors"
                      >
                        Send
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setReplyTarget(null)}
                        className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 px-1"
                      >
                        Cancel
                      </button>
                    </form>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </article>
  );
};

export default PostCard;
