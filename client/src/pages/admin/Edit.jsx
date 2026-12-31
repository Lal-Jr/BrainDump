import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { BASE } from '../../base';
import { fetchPost, updatePost, togglePublish, deletePost } from '../../lib/api';
import PostEditor from '../../components/admin/PostEditor';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useToast } from '../../context/ToastContext';

export default function Edit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [post, setPost] = useState(null);
  const [saving, setSaving] = useState(false);
  const [visibilitySaving, setVisibilitySaving] = useState(false);

  useEffect(() => {
    fetchPost(id).then(setPost).catch((e) => {
      toast.error(`Failed to load post: ${e.message}`);
      navigate('/admin');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Returns true on success, so the editor knows the changes are safe. Auto saves are silent.
  async function handleSave(fields, { silent = false } = {}) {
    setSaving(true);
    try {
      setPost(await updatePost(id, fields));
      if (!silent) toast.success('Saved');
      return true;
    } catch (e) {
      toast.error(`Save failed: ${e.message}`);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleVisibilityChange() {
    setVisibilitySaving(true);
    try {
      const updated = await togglePublish(id);
      setPost((p) => ({ ...p, published: updated.published }));
      toast.success(updated.published ? 'Post is public' : 'Post is private to you');
    } catch (e) {
      toast.error(`Visibility update failed: ${e.message}`);
    } finally {
      setVisibilitySaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this post permanently?')) return;
    try {
      await deletePost(id);
      navigate('/admin');
    } catch (e) {
      toast.error(`Delete failed: ${e.message}`);
    }
  }

  if (!post) return <LoadingSpinner text="Loading" />;

  return (
    <div className="mx-auto max-w-3xl animate-fade-in">
      <Link to="/admin" className="label transition-colors hover:text-brand-300">&larr; Posts</Link>

      <div className="mb-6 mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className={post.published ? 'badge-live' : 'badge-draft'}>{post.published ? 'Live' : 'Draft'}</span>
        <div className="flex flex-wrap items-center gap-2">
          {post.published && <a href={`${BASE}${post.slug}`} target="_blank" rel="noopener" className="btn-ghost">View ↗</a>}
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[12px] font-medium text-zinc-200">{post.published ? 'Public' : 'Private'}</p>
              <p className="mt-1 text-[10px] text-zinc-500">{post.published ? 'Visible to everyone' : 'Only you can see this'}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label="Keep this post private"
              aria-checked={!post.published}
              disabled={visibilitySaving || saving}
              onClick={handleVisibilityChange}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${post.published ? 'bg-zinc-700' : 'bg-brand-300'}`}
            >
              <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${post.published ? 'translate-x-1' : 'translate-x-6'}`} />
            </button>
          </div>
          <button onClick={handleDelete} className="btn-danger">Delete</button>
        </div>
      </div>

      {/* key: switching posts remounts the editor with fresh initial values.
          Only drafts auto save: on a live post a half-typed edit would go public. */}
      <PostEditor key={post.id} initial={post} onSave={handleSave} saving={saving} autoSave={!post.published} />
    </div>
  );
}
