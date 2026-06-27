import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import axios from '../services/api';
import { 
  FiShield, 
  FiUsers, 
  FiAlertTriangle, 
  FiCheckCircle, 
  FiTrash2, 
  FiUnlock, 
  FiLock,
  FiFileText
} from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';

const AdminPanel = () => {
  const { user: currentUser } = useContext(AuthContext);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [activeTab, setActiveTab] = useState('reports'); // 'reports' or 'users'
  const [loading, setLoading] = useState(true);

  // Redirect if not admin
  useEffect(() => {
    if (currentUser && !currentUser.isAdmin) {
      addToast('Unauthorized access. Administrator privileges required.', 'error');
      navigate('/');
    }
  }, [currentUser, navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const resUsers = await axios.get('/api/admin/users');
      setUsers(resUsers.data);

      const resReports = await axios.get('/api/admin/reports');
      setReports(resReports.data);
    } catch (err) {
      addToast('Failed to load administrative logs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleBlock = async (user) => {
    try {
      const { data } = await axios.post(`/api/admin/block/${user._id}`);
      setUsers(prev => 
        prev.map(u => u._id === user._id ? { ...u, isBlocked: data.user.isBlocked } : u)
      );
      // Synchronize reports list to reflect block status
      setReports(prev => 
        prev.map(r => r.reportedUser?._id === user._id 
          ? { ...r, reportedUser: { ...r.reportedUser, isBlocked: data.user.isBlocked } }
          : r
        )
      );
      addToast(data.message, 'success');
    } catch (err) {
      addToast('Failed to execute block status switch', 'error');
    }
  };

  const handleResolveReport = async (reportId) => {
    try {
      await axios.put(`/api/admin/reports/${reportId}`);
      setReports(prev => 
        prev.map(r => r._id === reportId ? { ...r, status: 'resolved' } : r)
      );
      addToast('Report resolved', 'success');
    } catch (err) {
      addToast('Error resolving flag', 'error');
    }
  };

  const handleDeletePost = async (postId, reportId) => {
    if (!window.confirm('Delete this reported post permanently?')) return;
    try {
      await axios.delete(`/api/admin/posts/${postId}`);
      addToast('Post deleted by admin', 'success');
      // If we had a report, resolve it
      if (reportId) {
        await handleResolveReport(reportId);
      }
      fetchData(); // Reload feeds
    } catch (err) {
      addToast('Error deleting post', 'error');
    }
  };

  const handleDeleteComment = async (commentId, reportId) => {
    if (!window.confirm('Delete this reported comment permanently?')) return;
    try {
      await axios.delete(`/api/admin/comments/${commentId}`);
      addToast('Comment deleted by admin', 'success');
      if (reportId) {
        await handleResolveReport(reportId);
      }
      fetchData();
    } catch (err) {
      addToast('Error deleting comment', 'error');
    }
  };

  return (
    <div className="flex-1 max-w-4xl mx-auto pb-20 md:pb-6">
      
      {/* Admin Panel Header */}
      <header className="sticky top-0 z-30 glass border-b border-slate-200/50 dark:border-darkBg-border/40 px-5 py-4 flex items-center gap-2">
        <FiShield className="text-brand text-2xl shrink-0" />
        <h1 className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Admin Dashboard</h1>
      </header>

      <div className="p-5 space-y-6">
        
        {/* Navigation tabs */}
        <div className="bg-slate-100 dark:bg-darkBg-card p-1 rounded-2xl flex select-none max-w-md">
          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-2 py-2.5 rounded-xl font-bold text-xs flex-1 justify-center transition-all ${
              activeTab === 'reports'
                ? 'bg-white text-brand dark:bg-darkBg shadow'
                : 'text-slate-400 dark:text-darkBg-textMuted hover:text-slate-600'
            }`}
          >
            <FiAlertTriangle />
            <span>Community Flags ({reports.filter(r => r.status === 'pending').length})</span>
          </button>
          
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 py-2.5 rounded-xl font-bold text-xs flex-1 justify-center transition-all ${
              activeTab === 'users'
                ? 'bg-white text-brand dark:bg-darkBg shadow'
                : 'text-slate-400 dark:text-darkBg-textMuted hover:text-slate-600'
            }`}
          >
            <FiUsers />
            <span>Users Management ({users.length})</span>
          </button>
        </div>

        {/* Dynamic logs display */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
          </div>
        ) : activeTab === 'reports' ? (
          
          /* REPORTS LIST VIEW */
          <div className="space-y-4">
            {reports.length === 0 ? (
              <div className="text-center p-8 bg-white dark:bg-darkBg-card border border-slate-200/50 dark:border-darkBg-border/40 rounded-2xl">
                <p className="text-slate-400 text-sm">No community reports submitted yet.</p>
              </div>
            ) : (
              reports.map((rep) => (
                <div 
                  key={rep._id} 
                  className={`p-5 bg-white dark:bg-darkBg-card border rounded-2xl shadow-sm space-y-4 ${
                    rep.status === 'resolved' 
                      ? 'border-slate-200/40 dark:border-darkBg-border/20 opacity-60' 
                      : 'border-amber-200/60 dark:border-amber-900/30'
                  }`}
                >
                  {/* Report Header stats */}
                  <div className="flex justify-between items-start gap-4">
                    <div className="text-xs space-y-1">
                      <p className="text-slate-500 dark:text-darkBg-textMuted">
                        Reported by <span className="font-bold text-slate-800 dark:text-slate-200">@{rep.reporter?.username}</span>
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-darkBg-textMuted font-semibold">
                        Submitted {formatDistanceToNow(new Date(rep.createdAt))} ago
                      </p>
                    </div>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase select-none ${
                      rep.status === 'resolved' 
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' 
                        : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                    }`}>
                      {rep.status}
                    </span>
                  </div>

                  {/* Flagged Item Details & Reason */}
                  <div className="p-3 bg-slate-50 dark:bg-darkBg/30 rounded-xl space-y-2 border border-slate-100 dark:border-darkBg-border/40">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-darkBg-textMuted flex items-center gap-1.5">
                      <FiFileText />
                      <span>Flagged Reason:</span>
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-200 italic">"{rep.reason}"</p>
                  </div>

                  {/* Context contents of the post/comment reported */}
                  {rep.post && !rep.comment && (
                    <div className="text-xs p-3 bg-rose-50/20 dark:bg-rose-950/10 border-l-4 border-rose-400 rounded-r-lg space-y-1">
                      <p className="font-bold text-slate-700 dark:text-slate-200">Flagged Post content (by @{rep.reportedUser?.username}):</p>
                      <p className="text-slate-500 dark:text-darkBg-textMuted line-clamp-2 italic">"{rep.post.content}"</p>
                    </div>
                  )}

                  {rep.comment && (
                    <div className="text-xs p-3 bg-rose-50/20 dark:bg-rose-950/10 border-l-4 border-rose-400 rounded-r-lg space-y-1">
                      <p className="font-bold text-slate-700 dark:text-slate-200">Flagged Comment content (by @{rep.reportedUser?.username}):</p>
                      <p className="text-slate-500 dark:text-darkBg-textMuted line-clamp-2 italic">"{rep.comment.content}"</p>
                    </div>
                  )}

                  {/* Admin actions row */}
                  {rep.status === 'pending' && (
                    <div className="flex gap-2 justify-end border-t border-slate-100 dark:border-darkBg-border/20 pt-3 select-none">
                      
                      {/* Block reported user */}
                      {rep.reportedUser && (
                        <button
                          onClick={() => handleToggleBlock(rep.reportedUser)}
                          className={`text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 border transition-all ${
                            rep.reportedUser.isBlocked
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-800'
                              : 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/20 dark:border-rose-800'
                          }`}
                        >
                          {rep.reportedUser.isBlocked ? <FiUnlock /> : <FiLock />}
                          <span>{rep.reportedUser.isBlocked ? 'Unblock User' : 'Block User'}</span>
                        </button>
                      )}

                      {/* Delete violating post */}
                      {rep.post && !rep.comment && (
                        <button
                          onClick={() => handleDeletePost(rep.post._id, rep._id)}
                          className="text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 bg-rose-500 hover:bg-rose-600 text-white shadow-sm transition-colors"
                        >
                          <FiTrash2 />
                          <span>Delete Post</span>
                        </button>
                      )}

                      {/* Delete violating comment */}
                      {rep.comment && (
                        <button
                          onClick={() => handleDeleteComment(rep.comment._id, rep._id)}
                          className="text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 bg-rose-500 hover:bg-rose-600 text-white shadow-sm transition-colors"
                        >
                          <FiTrash2 />
                          <span>Delete Comment</span>
                        </button>
                      )}

                      {/* Mark report as resolved */}
                      <button
                        onClick={() => handleResolveReport(rep._id)}
                        className="text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 bg-brand hover:bg-brand-dark text-white shadow-sm transition-colors"
                      >
                        <FiCheckCircle />
                        <span>Dismiss</span>
                      </button>
                    </div>
                  )}

                </div>
              ))
            )}
          </div>
        ) : (
          
          /* USERS MANAGEMENT VIEW */
          <div className="bg-white dark:bg-darkBg-card border border-slate-200/80 dark:border-darkBg-border/60 rounded-2xl shadow-sm overflow-hidden select-none">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-darkBg/60 text-slate-500 dark:text-darkBg-textMuted border-b border-slate-100 dark:border-darkBg-border/40 font-bold uppercase tracking-wider text-[11px]">
                    <th className="px-6 py-4">User Details</th>
                    <th className="px-6 py-4">Username</th>
                    <th className="px-6 py-4">Role</th>
                    <th className="px-6 py-4">Created Date</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-darkBg-border/20 text-slate-700 dark:text-slate-200">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/50 dark:hover:bg-darkBg/10 transition-colors">
                      {/* Name Card */}
                      <td className="px-6 py-4 flex items-center gap-3">
                        <img 
                          src={u.profilePic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80'} 
                          alt="" 
                          className="w-9 h-9 rounded-full object-cover border border-slate-100 dark:border-darkBg-border"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-slate-100 truncate">{u.fullName}</p>
                          <p className="text-[11px] text-slate-400 dark:text-darkBg-textMuted truncate">{u.email}</p>
                        </div>
                      </td>
                      {/* Username */}
                      <td className="px-6 py-4 font-semibold">@{u.username}</td>
                      {/* Role */}
                      <td className="px-6 py-4 font-semibold text-xs">
                        <span className={`px-2.5 py-0.5 rounded-full ${
                          u.isAdmin 
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300' 
                            : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                        }`}>
                          {u.isAdmin ? 'Admin' : 'User'}
                        </span>
                      </td>
                      {/* Date */}
                      <td className="px-6 py-4 text-xs font-medium text-slate-400 dark:text-darkBg-textMuted">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      {/* Block buttons */}
                      <td className="px-6 py-4 text-right">
                        {!u.isAdmin ? (
                          <button
                            onClick={() => handleToggleBlock(u)}
                            className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all ${
                              u.isBlocked
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-800'
                                : 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/20 dark:border-rose-800'
                            }`}
                          >
                            {u.isBlocked ? 'Unblock' : 'Block'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-300 dark:text-darkBg-textMuted font-semibold select-none">Banned Bypass</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminPanel;
