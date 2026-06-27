import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import axios from '../services/api';
import UserList from '../components/common/UserList';
import PostCard from '../components/post/PostCard';
import { UserCardSkeleton, PostCardSkeleton } from '../components/common/Skeleton';
import { FiSearch, FiUser, FiMessageSquare, FiTrendingUp } from 'react-icons/fi';

const Search = () => {
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('users'); // 'users' or 'posts'
  const [userResults, setUserResults] = useState([]);
  const [postResults, setPostResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [trending, setTrending] = useState([]);

  // Fetch query parameter from URL on load
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const q = searchParams.get('q') || '';
    if (q) {
      setQuery(q);
      triggerSearch(q, activeTab);
    } else {
      // If empty search, fetch trending list
      axios.get('/api/posts/trending')
        .then(res => setTrending(res.data))
        .catch(console.error);
    }
  }, [location.search]);

  // Re-trigger search when switching tabs
  useEffect(() => {
    if (query.trim()) {
      triggerSearch(query, activeTab);
    }
  }, [activeTab]);

  const triggerSearch = async (searchVal, tab) => {
    if (!searchVal.trim()) {
      setUserResults([]);
      setPostResults([]);
      return;
    }

    setLoading(true);
    try {
      if (tab === 'users') {
        const { data } = await axios.get(`/api/users/search?q=${encodeURIComponent(searchVal)}`);
        setUserResults(data);
      } else {
        const { data } = await axios.get(`/api/posts/search?q=${encodeURIComponent(searchVal)}`);
        setPostResults(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setQuery(e.target.value);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    triggerSearch(query, activeTab);
  };

  const handlePostDelete = (postId) => {
    if (!window.confirm('Delete post permanently?')) return;
    axios.delete(`/api/posts/${postId}`)
      .then(() => {
        setPostResults(prev => prev.filter(p => p._id !== postId));
      })
      .catch(console.error);
  };

  return (
    <div className="flex-1 max-w-2xl mx-auto pb-20 md:pb-6">
      
      {/* Search Input header bar */}
      <header className="sticky top-0 z-30 glass border-b border-slate-200/50 dark:border-darkBg-border/40 p-5">
        <form onSubmit={handleSearchSubmit} className="relative">
          <FiSearch className="absolute left-4 top-3.5 text-slate-400 text-lg" />
          <input
            type="text"
            placeholder="Search users or posts..."
            value={query}
            onChange={handleInputChange}
            className="w-full bg-white dark:bg-darkBg-card border border-slate-200 dark:border-darkBg-border/80 focus:border-brand rounded-2xl pl-12 pr-4 py-3 text-sm focus:outline-none text-slate-800 dark:text-slate-100 shadow-sm"
          />
        </form>
      </header>

      <div className="p-5 space-y-6">
        {/* Tab selection row */}
        <div className="bg-slate-100 dark:bg-darkBg-card p-1 rounded-2xl flex select-none">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 py-2.5 rounded-xl font-bold text-xs flex-1 justify-center transition-all ${
              activeTab === 'users'
                ? 'bg-white text-brand dark:bg-darkBg shadow'
                : 'text-slate-400 dark:text-darkBg-textMuted hover:text-slate-600'
            }`}
          >
            <FiUser />
            <span>Accounts</span>
          </button>
          
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex items-center gap-2 py-2.5 rounded-xl font-bold text-xs flex-1 justify-center transition-all ${
              activeTab === 'posts'
                ? 'bg-white text-brand dark:bg-darkBg shadow'
                : 'text-slate-400 dark:text-darkBg-textMuted hover:text-slate-600'
            }`}
          >
            <FiMessageSquare />
            <span>Posts</span>
          </button>
        </div>

        {/* Results results lists */}
        <div>
          {loading ? (
            <div className="space-y-4">
              {activeTab === 'users' 
                ? Array(3).fill(0).map((_, i) => <UserCardSkeleton key={i} />)
                : <PostCardSkeleton />
              }
            </div>
          ) : query.trim() ? (
            activeTab === 'users' ? (
              userResults.length === 0 ? (
                <div className="text-center p-8 bg-white dark:bg-darkBg-card border border-slate-200/50 dark:border-darkBg-border/40 rounded-2xl">
                  <p className="text-slate-400 text-sm">No accounts match your query.</p>
                </div>
              ) : (
                <UserList users={userResults} />
              )
            ) : (
              postResults.length === 0 ? (
                <div className="text-center p-8 bg-white dark:bg-darkBg-card border border-slate-200/50 dark:border-darkBg-border/40 rounded-2xl">
                  <p className="text-slate-400 text-sm">No posts match your query.</p>
                </div>
              ) : (
                <div className="space-y-5">
                  {postResults.map(p => <PostCard key={p._id} post={p} onDelete={handlePostDelete} />)}
                </div>
              )
            )
          ) : (
            // Default blank search state: show trending trending tags
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2 font-bold text-slate-800 dark:text-slate-100">
                <FiTrendingUp className="text-brand text-lg" />
                <h3 className="text-sm uppercase tracking-wider">Trending topics</h3>
              </div>
              <div className="grid gap-3">
                {trending.map((trend) => (
                  <Link
                    key={trend.tag}
                    to={`/search?q=${encodeURIComponent(trend.tag)}`}
                    className="p-4 bg-white dark:bg-darkBg-card border border-slate-200/60 dark:border-darkBg-border/50 rounded-2xl flex justify-between items-center hover:border-brand dark:hover:border-brand-light transition-all"
                  >
                    <span className="font-bold text-slate-700 dark:text-slate-200">{trend.tag}</span>
                    <span className="text-xs text-slate-400 dark:text-darkBg-textMuted font-semibold">{trend.count} posts</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default Search;
