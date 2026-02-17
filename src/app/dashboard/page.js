'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import Image from 'next/image';

export default function DashboardPage() {
    const supabase = createClient();
    const router = useRouter();

    const [user, setUser] = useState(null);
    const [bookmarks, setBookmarks] = useState([]);
    const [title, setTitle] = useState('');
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState(null); // holds bookmark id to delete

    // Auth check
    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
            } else {
                setUser(user);
                fetchBookmarks(user.id);
            }
        };
        getUser();

        // ─This fires in ALL tabs when auth state changes 
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (event, session) => {
                console.log('Auth event:', event);
                if (event === 'SIGNED_OUT' || !session) {
                    router.push('/login');
                }
            }
        );

        // Cleanup listener when component unmounts
        return () => subscription.unsubscribe();
    }, []);

    // Fetch bookmarks
    const fetchBookmarks = async (userId) => {
        const { data } = await supabase
            .from('bookmarks')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        setBookmarks(data || []);
        setLoading(false);
    };

    // Realtime subscription
    useEffect(() => {
        if (!user) return;

        const channel = supabase
            .channel('bookmarks-realtime')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'bookmarks', filter: `user_id=eq.${user.id}` },
                (payload) => {
                    if (payload.eventType === 'INSERT') {
                        setBookmarks((prev) => [payload.new, ...prev]);
                    } else if (payload.eventType === 'DELETE') {
                        setBookmarks((prev) => prev.filter((b) => b.id !== payload.old.id));
                    }
                }
            )
            .subscribe();

        return () => supabase.removeChannel(channel);
    }, [user]);

    // Add bookmark
    const handleAdd = async (e) => {
        e.preventDefault();
        if (!title.trim() || !url.trim()) return;
        setAdding(true);

        const formattedUrl = url.startsWith('http') ? url : `https://${url}`;

        await supabase.from('bookmarks').insert({
            user_id: user.id,
            title: title.trim(),
            url: formattedUrl,
        });

        setTitle('');
        setUrl('');
        setAdding(false);
    };


    // Delete bookmark 
    const handleDeleteConfirmed = async () => {
        const idToDelete = deleteConfirm;

        //  Optimistically remove from UI immediately
        setBookmarks((prev) => prev.filter((b) => b.id !== idToDelete));
        setDeleteConfirm(null);

        // Then delete from database
        await supabase.from('bookmarks').delete().eq('id', idToDelete);
    };

    // Logout
    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/');
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900">

            {/* Ambient blobs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-500 rounded-full filter blur-3xl opacity-10" />
                <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-500 rounded-full filter blur-3xl opacity-10" />
            </div>

            {/*  Delete Confirmation Modal  */}
            {deleteConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => setDeleteConfirm(null)}
                    />
                    {/* Modal */}
                    <div className="relative bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
                        {/* Icon */}
                        <div className="flex justify-center mb-4">
                            <div className="w-12 h-12 bg-red-500/10 rounded-xl flex items-center justify-center">
                                <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </div>
                        </div>
                        <h3 className="text-white font-semibold text-center text-lg mb-1">Delete Bookmark?</h3>
                        <p className="text-slate-400 text-sm text-center mb-6">
                            This bookmark will be permanently removed. This action cannot be undone.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setDeleteConfirm(null)}
                                className="flex-1 py-2.5 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:border-white/30 text-sm font-medium transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDeleteConfirmed}
                                className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-all"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Navbar */}
            <nav className="relative z-10 border-b border-white/10 bg-slate-900/60 backdrop-blur-xl">
                <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg flex items-center justify-center">
                            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                            </svg>
                        </div>
                        <span className="text-white font-bold">SmartBookmark</span>
                    </div>

                    <div className="flex items-center gap-4">
                        {user && (
                            <div className="flex items-center gap-2">
                                <Image
                                    src={user.user_metadata?.avatar_url}
                                    alt="avatar"
                                    width={32}
                                    height={32}
                                    className="rounded-full border border-white/20"
                                />
                                <span className="text-slate-300 text-sm hidden sm:block">
                                    {user.user_metadata?.full_name}
                                </span>
                            </div>
                        )}
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 text-sm text-slate-400 hover:text-white border border-white/10 hover:border-white/30 px-4 py-2 rounded-lg transition-all"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            Logout
                        </button>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="relative z-10 max-w-4xl mx-auto px-6 py-10">

                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-white mb-1">My Bookmarks</h1>
                    <p className="text-slate-400 text-sm">
                        {bookmarks.length} saved link{bookmarks.length !== 1 ? 's' : ''}
                    </p>
                </div>

                {/* Add Bookmark Form */}
                <div className="relative mb-8">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl blur opacity-30" />
                    <form
                        onSubmit={handleAdd}
                        className="relative bg-slate-900/90 border border-white/10 rounded-2xl p-6"
                    >
                        <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
                            <span className="w-6 h-6 bg-purple-500/20 text-purple-400 rounded-md flex items-center justify-center text-xs">+</span>
                            Add a new bookmark
                        </h2>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <input
                                type="text"
                                placeholder="Title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="flex-1 bg-white/5 border border-white/10 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500/50 focus:bg-white/10 transition-all"
                            />
                            <input
                                type="text"
                                placeholder="https://example.com"
                                value={url}
                                onChange={(e) => setUrl(e.target.value)}
                                className="flex-1 bg-white/5 border border-white/10 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-purple-500/50 focus:bg-white/10 transition-all"
                            />
                            <button
                                type="submit"
                                disabled={adding}
                                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                {adding ? 'Saving...' : 'Save'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Bookmarks List */}
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : bookmarks.length === 0 ? (
                    <div className="text-center py-20">
                        <div className="text-5xl mb-4">🔖</div>
                        <p className="text-slate-400 text-lg font-medium">No bookmarks yet</p>
                        <p className="text-slate-500 text-sm mt-1">Add your first one using the form above!</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {bookmarks.map((bookmark) => (
                            <div
                                key={bookmark.id}
                                className="group bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl p-4 flex items-center justify-between transition-all duration-200"
                            >
                                <div className="flex items-center gap-4 min-w-0">
                                    {/* Favicon */}
                                    <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={`https://www.google.com/s2/favicons?domain=${bookmark.url}&sz=32`}
                                            alt=""
                                            className="w-5 h-5"
                                            onError={(e) => { e.target.style.display = 'none'; }}
                                        />
                                    </div>
                                    <div className="min-w-0">

                                        <p className="text-white font-semibold text-base leading-snug truncate">
                                            {bookmark.title}
                                        </p>
                                        <a
                                            href={bookmark.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-slate-400 hover:text-purple-400 text-xs truncate block transition-colors mt-0.5"
                                        >
                                            {bookmark.url}
                                        </a>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                                    <a
                                        href={bookmark.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                                        title="Open link"
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                        </svg>
                                    </a>

                                    <button
                                        onClick={() => setDeleteConfirm(bookmark.id)}
                                        className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                                        title="Delete bookmark"
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}