"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabaseClient";

const BOOKMARKS_PER_PAGE = 3;

type Bookmark = {
  id: string;
  user_id: string;
  title: string;
  url: string;
  created_at: string;
};

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loadingBookmarks, setLoadingBookmarks] = useState(false);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    if (params?.get("error") === "auth_callback") {
      setError("Sign-in failed. Please try again.");
    }

    const getInitialSession = async () => {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();
      if (error) {
        console.error(error);
      }
      setUser(session?.user ?? null);
      setAuthChecked(true);
    };

    getInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session) {
        setBookmarks([]);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadBookmarks = useCallback(async (currentUser: User) => {
    setLoadingBookmarks(true);
    setError(null);
    const { data, error } = await supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      setError("Failed to load bookmarks.");
    } else {
      setBookmarks(data ?? []);
    }
    setLoadingBookmarks(false);
  }, []);

  useEffect(() => {
    if (user) {
      loadBookmarks(user);
    }
  }, [user, loadBookmarks]);

  const totalPages = Math.max(1, Math.ceil(bookmarks.length / BOOKMARKS_PER_PAGE));
  const paginatedBookmarks = bookmarks.slice(
    (currentPage - 1) * BOOKMARKS_PER_PAGE,
    currentPage * BOOKMARKS_PER_PAGE,
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("bookmarks-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookmarks",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newB = payload.new as Bookmark;
            setBookmarks((prev) =>
              prev.some((b) => b.id === newB.id)
                ? prev
                : [newB, ...prev],
            );
          } else if (payload.eventType === "DELETE") {
            setBookmarks((prev) =>
              prev.filter((b) => b.id !== (payload.old as Bookmark).id),
            );
          } else if (payload.eventType === "UPDATE") {
            setBookmarks((prev) =>
              prev.map((b) =>
                b.id === (payload.new as Bookmark).id
                  ? (payload.new as Bookmark)
                  : b,
              ),
            );
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  type OAuthProvider = "google" | "github";

  const handleLogin = async (provider: OAuthProvider) => {
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback`
            : undefined,
      },
    });
    if (error) {
      console.error(error);
      const providerNotEnabled =
        error.message?.includes("not enabled") ||
        error.message?.includes("validation_failed");
      const msg = providerNotEnabled
        ? `${provider === "google" ? "Google" : "GitHub"} sign-in is not enabled. In Supabase go to: Authentication → Providers → ${provider === "google" ? "Google" : "GitHub"}, turn it ON and add Client ID & Secret.`
        : `Failed to start ${provider} login.`;
      setError(msg);
    }
  };

  const handleLogout = async () => {
    setError(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error(error);
      setError("Failed to log out.");
    }
  };

  const handleAddBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim() || !url.trim()) {
      setError("Please provide both title and URL.");
      return;
    }

    setAdding(true);
    setError(null);

    let normalizedUrl = url.trim();
    if (!/^https?:\/\//i.test(normalizedUrl)) {
      normalizedUrl = "https://" + normalizedUrl;
    }

    const { data: newBookmark, error } = await supabase
      .from("bookmarks")
      .insert({
        title: title.trim(),
        url: normalizedUrl,
        user_id: user.id,
      })
      .select()
      .single();

    if (error) {
      console.error(error);
      setError("Failed to add bookmark.");
    } else if (newBookmark) {
      setTitle("");
      setUrl("");
      setBookmarks((prev) => [newBookmark as Bookmark, ...prev]);
      setCurrentPage(1);
    }

    setAdding(false);
  };

  const handleDeleteBookmark = async (id: string) => {
    if (!user) return;
    const deleted = bookmarks.find((b) => b.id === id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
    setDeletingId(id);
    setError(null);

    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      console.error(error);
      setError("Failed to delete bookmark.");
      if (deleted) {
        setBookmarks((prev) =>
          [deleted, ...prev].sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          ),
        );
      }
    }
    setDeletingId(null);
  };

  if (!authChecked) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center gap-6 py-16">
        <div className="max-w-md space-y-3 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">
            Your bookmarks, synced and private
          </h2>
          <p className="text-sm text-slate-400">
            Sign in to save links you care about. Bookmarks are scoped to your
            account and update in real time across tabs.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            onClick={() => handleLogin("google")}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-4 py-2.5 text-sm font-medium text-slate-900 shadow hover:bg-slate-100"
          >
            <GoogleIcon />
            <span>Continue with Google</span>
          </button>
          <button
            onClick={() => handleLogin("github")}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-100 shadow hover:bg-slate-700"
          >
            <GitHubIcon />
            <span>Continue with GitHub</span>
          </button>
        </div>
        {error && (
          <p className="max-w-md text-center text-xs text-red-400">{error}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">
            Welcome back
          </h2>
          <p className="text-xs text-slate-400">
            Signed in as {user.email ?? user.id}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
        >
          Log out
        </button>
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-medium tracking-tight text-slate-200">
          Add a new bookmark
        </h3>
        <form
          onSubmit={handleAddBookmark}
          className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-4 shadow-sm"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1 space-y-1">
              <label className="text-xs text-slate-400" htmlFor="title">
                Title
              </label>
              <input
                id="title"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                placeholder="e.g. Supabase docs"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="flex-[1.4] space-y-1">
              <label className="text-xs text-slate-400" htmlFor="url">
                URL
              </label>
              <input
                id="url"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
                placeholder="https://supabase.com/docs"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={adding}
              className="inline-flex items-center rounded-md bg-sky-500 px-3 py-1.5 text-xs font-medium text-white shadow hover:bg-sky-400 disabled:opacity-60"
            >
              {adding ? "Adding..." : "Add bookmark"}
            </button>
          </div>
          {error && (
            <p className="max-w-md pt-1 text-xs text-red-400">{error}</p>
          )}
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium tracking-tight text-slate-200">
            Your bookmarks
          </h3>
          <span className="text-[11px] text-slate-500">
            Realtime updates across tabs
          </span>
        </div>
        <div className="min-h-[80px] rounded-lg border border-slate-800 bg-slate-900/60 p-3 sm:p-4">
          {loadingBookmarks ? (
            <div className="animate-pulse text-xs text-slate-400">
              Loading bookmarks...
            </div>
          ) : bookmarks.length === 0 ? (
            <p className="text-xs text-slate-400">
              No bookmarks yet. Add your first one above.
            </p>
          ) : (
            <>
              <ul className="space-y-2">
                {paginatedBookmarks.map((b) => (
                <li
                  key={b.id}
                  className="flex items-start justify-between gap-3 rounded-md border border-slate-800 bg-slate-900/80 px-3 py-2"
                >
                  <div className="space-y-1">
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all text-sm font-medium text-sky-400 hover:underline"
                    >
                      {b.title || b.url}
                    </a>
                    <p className="break-all text-[11px] text-slate-500">
                      {b.url}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Saved {new Date(b.created_at).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteBookmark(b.id)}
                    disabled={deletingId === b.id}
                    className="ml-2 text-[11px] text-red-300 hover:text-red-400 disabled:opacity-60"
                  >
                    {deletingId === b.id ? "Deleting..." : "Delete"}
                  </button>
                </li>
              ))}
              </ul>
              {bookmarks.length > BOOKMARKS_PER_PAGE && (
                <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    className="rounded border border-slate-600 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-slate-500">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={currentPage >= totalPages}
                    className="rounded border border-slate-600 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
