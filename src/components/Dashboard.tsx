"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { List, Item } from "@/lib/types";

type Props = {
  userEmail: string;
  initialLists: List[];
  initialItems: Item[];
};

export default function Dashboard({
  userEmail,
  initialLists,
  initialItems,
}: Props) {
  const [lists, setLists] = useState<List[]>(initialLists);
  const [items, setItems] = useState<Item[]>(initialItems);
  const [selectedListId, setSelectedListId] = useState<string | null>(
    initialLists[0]?.id || null
  );
  const [newListName, setNewListName] = useState("");
  const [newItemText, setNewItemText] = useState("");
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingListName, setEditingListName] = useState("");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemText, setEditingItemText] = useState("");
  const [confirmDeleteListId, setConfirmDeleteListId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  const selectedList = lists.find((l) => l.id === selectedListId);
  const listItems = items
    .filter((i) => i.list_id === selectedListId)
    .sort((a, b) => {
      // Open items first, then by position
      if (a.is_done !== b.is_done) return a.is_done ? 1 : -1;
      return a.position - b.position;
    });

  // Update open counts whenever items change
  useEffect(() => {
    setLists((prev) =>
      prev.map((list) => ({
        ...list,
        open_count: items.filter((i) => i.list_id === list.id && !i.is_done).length,
      }))
    );
  }, [items]);

  // --- Auth ---
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  // --- Lists ---
  const createList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    setLoading(true);

    setError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Your session has expired. Please log in again.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("lists")
      .insert({ name: newListName.trim(), user_id: user.id })
      .select()
      .single();

    if (error) setError("Couldn't create the list. Please try again.");
    if (!error && data) {
      setLists((prev) => [...prev, { ...data, open_count: 0 }]);
      setSelectedListId(data.id);
      setNewListName("");
      setSidebarOpen(false);
    }
    setLoading(false);
  };

  const startRenameList = (list: List) => {
    setEditingListId(list.id);
    setEditingListName(list.name);
  };

  const saveRenameList = async () => {
    if (!editingListId || !editingListName.trim()) {
      setEditingListId(null);
      return;
    }

    setError(null);
    const { error } = await supabase
      .from("lists")
      .update({ name: editingListName.trim() })
      .eq("id", editingListId);

    if (error) setError("Couldn't rename the list. Please try again.");
    if (!error) {
      setLists((prev) =>
        prev.map((l) =>
          l.id === editingListId ? { ...l, name: editingListName.trim() } : l
        )
      );
    }
    setEditingListId(null);
  };

  const deleteList = async (listId: string) => {
    // Items are removed by the database's ON DELETE CASCADE
    setError(null);
    const { error } = await supabase.from("lists").delete().eq("id", listId);

    if (error) setError("Couldn't delete the list. Please try again.");
    if (!error) {
      setLists((prev) => prev.filter((l) => l.id !== listId));
      setItems((prev) => prev.filter((i) => i.list_id !== listId));
      if (selectedListId === listId) {
        const remaining = lists.filter((l) => l.id !== listId);
        setSelectedListId(remaining[0]?.id || null);
      }
    }
    setConfirmDeleteListId(null);
  };

  // --- Items ---
  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim() || !selectedListId) return;
    setLoading(true);

    const maxPos = listItems.reduce((max, i) => Math.max(max, i.position), 0);

    setError(null);
    const { data, error } = await supabase
      .from("items")
      .insert({
        list_id: selectedListId,
        text: newItemText.trim(),
        is_done: false,
        position: maxPos + 1,
      })
      .select()
      .single();

    if (error) setError("Couldn't add the item. Please try again.");
    if (!error && data) {
      setItems((prev) => [...prev, data]);
      setNewItemText("");
    }
    setLoading(false);
  };

  const toggleItem = async (item: Item) => {
    setError(null);
    const { error } = await supabase
      .from("items")
      .update({ is_done: !item.is_done })
      .eq("id", item.id);

    if (error) setError("Couldn't update the item. Please try again.");
    if (!error) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, is_done: !i.is_done } : i
        )
      );
    }
  };

  const startEditItem = (item: Item) => {
    setEditingItemId(item.id);
    setEditingItemText(item.text);
  };

  const saveEditItem = async () => {
    if (!editingItemId || !editingItemText.trim()) {
      setEditingItemId(null);
      return;
    }

    setError(null);
    const { error } = await supabase
      .from("items")
      .update({ text: editingItemText.trim() })
      .eq("id", editingItemId);

    if (error) setError("Couldn't save the change. Please try again.");
    if (!error) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === editingItemId ? { ...i, text: editingItemText.trim() } : i
        )
      );
    }
    setEditingItemId(null);
  };

  const deleteItem = async (itemId: string) => {
    setError(null);
    const { error } = await supabase.from("items").delete().eq("id", itemId);
    if (error) setError("Couldn't delete the item. Please try again.");
    if (!error) {
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Mobile header */}
      <div className="md:hidden flex items-center justify-between bg-white border-b border-slate-200 px-4 py-3">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 rounded-lg hover:bg-slate-100"
          aria-label="Toggle lists"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h1 className="font-semibold text-lg">Todo Lists</h1>
        <button
          onClick={handleLogout}
          className="text-sm text-slate-500 hover:text-slate-800"
        >
          Log out
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-30 w-72 bg-white border-r border-slate-200 transform transition-transform duration-200 ease-in-out
          md:relative md:translate-x-0 md:flex md:flex-col
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="p-4 border-b border-slate-200 hidden md:block">
          <div className="flex items-center justify-between">
            <h1 className="font-bold text-xl text-slate-900">Todo Lists</h1>
            <button
              onClick={handleLogout}
              className="text-sm text-slate-500 hover:text-slate-800"
            >
              Log out
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-1 truncate">{userEmail}</p>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 mb-2">
            Your Lists
          </h2>

          {lists.length === 0 && (
            <p className="text-sm text-slate-400 px-2 py-4">No lists yet. Create one below.</p>
          )}

          <ul className="space-y-1">
            {lists.map((list) => (
              <li key={list.id}>
                {editingListId === list.id ? (
                  <div className="flex gap-1 px-1">
                    <input
                      autoFocus
                      value={editingListName}
                      onChange={(e) => setEditingListName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveRenameList();
                        if (e.key === "Escape") setEditingListId(null);
                      }}
                      onBlur={saveRenameList}
                      className="flex-1 px-2 py-1.5 text-sm rounded border border-blue-400 focus:outline-none"
                    />
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setSelectedListId(list.id);
                      setSidebarOpen(false);
                    }}
                    className={`
                      w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between group
                      ${selectedListId === list.id
                        ? "bg-blue-50 text-blue-700 font-medium"
                        : "hover:bg-slate-50 text-slate-700"}
                    `}
                  >
                    <span className="truncate">{list.name}</span>
                    <span className="flex items-center gap-1 ml-2">
                      <span
                        className={`
                          text-xs px-1.5 py-0.5 rounded-full
                          ${selectedListId === list.id ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-500"}
                        `}
                      >
                        {list.open_count ?? 0}
                      </span>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          startRenameList(list);
                        }}
                        className="md:opacity-0 md:group-hover:opacity-100 p-1 hover:bg-slate-200 rounded"
                        title="Rename"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </span>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteListId(list.id);
                        }}
                        className="md:opacity-0 md:group-hover:opacity-100 p-1 hover:bg-red-100 text-red-500 rounded"
                        title="Delete"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </span>
                    </span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Create list form */}
        <div className="p-3 border-t border-slate-200">
          <form onSubmit={createList} className="flex gap-2">
            <input
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="New list name…"
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={loading || !newListName.trim()}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm rounded-lg font-medium"
            >
              Add
            </button>
          </form>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0">
        {selectedList ? (
          <>
            <div className="bg-white border-b border-slate-200 px-4 md:px-8 py-4">
              <h2 className="text-xl font-semibold text-slate-900">{selectedList.name}</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                {selectedList.open_count ?? 0} open item{(selectedList.open_count ?? 0) !== 1 ? "s" : ""}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
              {/* Add item form */}
              <form onSubmit={addItem} className="flex gap-2 mb-6">
                <input
                  value={newItemText}
                  onChange={(e) => setNewItemText(e.target.value)}
                  placeholder="Add a new item…"
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                <button
                  type="submit"
                  disabled={loading || !newItemText.trim()}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm rounded-lg font-medium whitespace-nowrap"
                >
                  Add item
                </button>
              </form>

              {/* Items list */}
              {listItems.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-12">
                  No items yet. Add one above!
                </p>
              ) : (
                <ul className="space-y-2">
                  {listItems.map((item) => (
                    <li
                      key={item.id}
                      className={`
                        flex items-center gap-3 bg-white rounded-xl border border-slate-200 px-4 py-3 group
                        ${item.is_done ? "opacity-60" : ""}
                      `}
                    >
                      <button
                        onClick={() => toggleItem(item)}
                        className={`
                          flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition
                          ${item.is_done
                            ? "bg-green-500 border-green-500 text-white"
                            : "border-slate-300 hover:border-blue-400"}
                        `}
                        aria-label={item.is_done ? "Mark as not done" : "Mark as done"}
                      >
                        {item.is_done && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </button>

                      {editingItemId === item.id ? (
                        <input
                          autoFocus
                          value={editingItemText}
                          onChange={(e) => setEditingItemText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEditItem();
                            if (e.key === "Escape") setEditingItemId(null);
                          }}
                          onBlur={saveEditItem}
                          className="flex-1 px-2 py-1 text-sm rounded border border-blue-400 focus:outline-none"
                        />
                      ) : (
                        <span
                          onDoubleClick={() => startEditItem(item)}
                          className={`flex-1 text-sm cursor-pointer ${item.is_done ? "line-through text-slate-400" : "text-slate-800"}`}
                        >
                          {item.text}
                        </span>
                      )}

                      <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition">
                        <button
                          onClick={() => startEditItem(item)}
                          className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600"
                          title="Edit"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm("Delete this item?")) deleteItem(item.id);
                          }}
                          className="p-1.5 hover:bg-red-50 rounded text-slate-400 hover:text-red-500"
                          title="Delete"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400">
            <div className="text-center">
              <p className="text-lg mb-2">No list selected</p>
              <p className="text-sm">Create a list from the sidebar to get started</p>
            </div>
          </div>
        )}
      </main>

      {error && (
        <div role="alert" className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-sm flex items-center justify-between gap-3 bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200 shadow-lg">
          <span>{error}</span>
          <button onClick={() => setError(null)} aria-label="Dismiss" className="font-bold">×</button>
        </div>
      )}

      {/* Delete confirmation modal */}
      {confirmDeleteListId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Delete list?</h3>
            <p className="text-sm text-slate-500 mb-6">
              This will permanently delete the list and all its items. This cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmDeleteListId(null)}
                className="px-4 py-2 text-sm rounded-lg border border-slate-300 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteList(confirmDeleteListId)}
                className="px-4 py-2 text-sm rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
