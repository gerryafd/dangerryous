"use client";

import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import {
  Check,
  FileCode2,
  Loader2,
  Star,
  Trash2,
  TriangleAlert,
  UploadCloud,
  X,
} from "lucide-react";
import { GameThumb } from "@/components/ui/GameThumb";
import {
  GENRES,
  MODES,
  SLUG_REGEX,
  isGameMode,
  isGenre,
  slugify,
  type GameMode,
  type Genre,
} from "@/lib/catalog";
import {
  GAME_FILES_BUCKET,
  GAME_THUMBNAILS_BUCKET,
  formatBytes,
  removeStorageObjectByUrl,
  thumbnailContentType,
  thumbnailExtension,
  validateHtmlFile,
  validateThumbnailFile,
} from "@/lib/storage";
import { getSupabase } from "@/lib/supabase/client";
import type { Game, GameInsert, GameUpdate } from "@/lib/supabase/types";

type FieldErrors = Partial<
  Record<
    "title" | "slug" | "description" | "creator" | "genre" | "mode" | "rating" | "html" | "thumb",
    string
  >
>;

type GameFormModalProps = {
  /** null = tambah game baru; Game = edit game yang sudah ada. */
  game: Game | null;
  onClose: () => void;
  onSaved: (message: string) => void;
};

function describeDbError(error: { code?: string; message: string }, action: string): string {
  if (error.code === "23505") return "Slug sudah dipakai game lain. Gunakan slug berbeda.";
  if (error.code === "23514") return `Data tidak lolos validasi database: ${error.message}`;
  if (error.code === "42501" || error.code === "PGRST301") {
    return "Sesi admin tidak valid atau akses ditolak. Coba login ulang.";
  }
  return `Gagal ${action} game: ${error.message}`;
}

const BTN_SECONDARY =
  "btn-arcade inline-flex items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-stroke bg-transparent px-4 py-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-tsecondary hover:border-neon-cyan hover:text-white";

export function GameFormModal({ game, onClose, onSaved }: GameFormModalProps) {
  const initial = game;
  const supabase = getSupabase();

  // ---- Metadata ----
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  // Saat edit, slug tidak diubah otomatis saat judul berubah (kecuali dikosongkan).
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [description, setDescription] = useState(initial?.description ?? "");
  const [creator, setCreator] = useState(initial?.creator ?? "Dangerryous");
  const [genre, setGenre] = useState<string>(
    initial && isGenre(initial.genre) ? initial.genre : "Action",
  );
  const [mode, setMode] = useState<string>(
    initial && isGameMode(initial.mode) ? initial.mode : "Solo",
  );
  const [rating, setRating] = useState<string>(
    initial ? String(Number(initial.rating ?? 0)) : "0",
  );
  const [isFeatured, setIsFeatured] = useState(initial?.is_featured ?? false);
  const [isPublished, setIsPublished] = useState(initial?.is_published ?? true);
  // Reset high score (hanya saat edit dan game sudah punya high score).
  const [resetHighScore, setResetHighScore] = useState(false);
  const hasHighScore = Boolean(initial && Number(initial.high_score ?? 0) > 0);

  // ---- Files ----
  const [htmlFile, setHtmlFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreviewUrl, setThumbPreviewUrl] = useState<string | null>(null);
  const [removeThumb, setRemoveThumb] = useState(false);
  const [dragTarget, setDragTarget] = useState<"html" | "thumb" | null>(null);

  const htmlInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  // ---- Status ----
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Preview thumbnail (object URL) + cleanup.
  useEffect(() => {
    if (!thumbFile) {
      setThumbPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(thumbFile);
    setThumbPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [thumbFile]);

  // Tutup dengan Escape (kecuali saat menyimpan).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, saving]);

  const clearFieldError = (key: keyof FieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // ---- Handlers: judul & slug ----
  const handleTitleChange = (value: string) => {
    setTitle(value);
    clearFieldError("title");
    if (!slugTouched) setSlug(slugify(value));
  };

  const handleSlugChange = (value: string) => {
    const cleaned = value
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
    setSlug(cleaned);
    setSlugTouched(cleaned.length > 0);
    clearFieldError("slug");
  };

  // ---- Handlers: file ----
  const acceptHtml = (file: File | null | undefined) => {
    if (!file) return;
    const message = validateHtmlFile(file);
    if (message) {
      setHtmlFile(null);
      if (htmlInputRef.current) htmlInputRef.current.value = "";
      setFieldErrors((prev) => ({ ...prev, html: message }));
      return;
    }
    setHtmlFile(file);
    clearFieldError("html");
  };

  const acceptThumb = (file: File | null | undefined) => {
    if (!file) return;
    const message = validateThumbnailFile(file);
    if (message) {
      setThumbFile(null);
      if (thumbInputRef.current) thumbInputRef.current.value = "";
      setFieldErrors((prev) => ({ ...prev, thumb: message }));
      return;
    }
    setThumbFile(file);
    setRemoveThumb(false);
    clearFieldError("thumb");
  };

  const handleDrop = (target: "html" | "thumb") => (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragTarget(null);
    if (saving) return;
    const file = event.dataTransfer.files?.[0];
    if (target === "html") acceptHtml(file);
    else acceptThumb(file);
  };

  const handleDragOver = (target: "html" | "thumb") => (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!saving) setDragTarget(target);
  };

  const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragTarget(null);
  };

  // ---- Submit ----
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSubmitError(null);

    const cleanTitle = title.trim();
    const cleanSlug = slug.trim().toLowerCase();
    const cleanDescription = description.trim();
    const cleanCreator = creator.trim() || "Dangerryous";
    const ratingNumber = rating.trim() === "" ? 0 : Number(rating);

    const errors: FieldErrors = {};
    if (!cleanTitle) errors.title = "Judul game wajib diisi.";
    else if (cleanTitle.length > 100) errors.title = "Judul maksimal 100 karakter.";

    if (!cleanSlug) errors.slug = "Slug wajib diisi.";
    else if (cleanSlug.length > 120) errors.slug = "Slug maksimal 120 karakter.";
    else if (!SLUG_REGEX.test(cleanSlug)) {
      errors.slug =
        "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (tidak di awal/akhir).";
    }

    if (!cleanDescription) errors.description = "Deskripsi singkat wajib diisi.";
    else if (cleanDescription.length > 500) errors.description = "Deskripsi maksimal 500 karakter.";

    if (cleanCreator.length > 60) errors.creator = "Nama pembuat maksimal 60 karakter.";

    if (!GENRES.includes(genre as Genre)) errors.genre = "Pilih kategori yang valid.";
    if (!MODES.includes(mode as GameMode)) errors.mode = "Pilih mode permainan yang valid.";

    if (!Number.isFinite(ratingNumber) || ratingNumber < 0 || ratingNumber > 5) {
      errors.rating = "Rating harus di antara 0 dan 5.";
    }

    if (htmlFile) {
      const message = validateHtmlFile(htmlFile);
      if (message) errors.html = message;
    } else if (!initial) {
      errors.html = "File game (.html) wajib diunggah.";
    }

    if (thumbFile) {
      const message = validateThumbnailFile(thumbFile);
      if (message) errors.thumb = message;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSaving(true);

    const id = initial?.id ?? crypto.randomUUID();
    const stamp = Date.now();
    const uploaded: { bucket: string; path: string }[] = [];

    try {
      // 1) Pastikan slug belum dipakai game lain.
      let slugQuery = supabase.from("games").select("id").eq("slug", cleanSlug);
      if (initial) slugQuery = slugQuery.neq("id", initial.id);
      const { data: slugTaken, error: slugCheckError } = await slugQuery.limit(1).maybeSingle();
      if (slugCheckError) throw new Error(`Gagal memeriksa slug: ${slugCheckError.message}`);
      if (slugTaken) {
        setFieldErrors({ slug: "Slug sudah dipakai game lain. Gunakan slug berbeda." });
        setSaving(false);
        return;
      }

      let newHtmlUrl: string | null = null;
      let newThumbUrl: string | null = null;

      // 2) Upload file game .html (nama unik per versi untuk menghindari cache lama).
      if (htmlFile) {
        const path = `${id}/game-${stamp}.html`;
        // Bungkus ulang sebagai Blob dengan MIME eksplisit: sebagian browser/OS
        // memberi File.type kosong atau application/octet-stream untuk .html,
        // padahal bucket game-files hanya menerima text/html.
        const htmlBlob = new Blob([await htmlFile.arrayBuffer()], { type: "text/html" });
        const { error: uploadError } = await supabase.storage
          .from(GAME_FILES_BUCKET)
          .upload(path, htmlBlob, {
            contentType: "text/html",
            cacheControl: "3600",
            upsert: false,
          });
        if (uploadError) throw new Error(`Gagal mengunggah file game: ${uploadError.message}`);
        uploaded.push({ bucket: GAME_FILES_BUCKET, path });
        newHtmlUrl = supabase.storage.from(GAME_FILES_BUCKET).getPublicUrl(path).data.publicUrl;
      }

      // 3) Upload thumbnail (opsional).
      if (thumbFile) {
        const ext = thumbnailExtension(thumbFile);
        const thumbMime = thumbnailContentType(ext);
        const path = `${id}/thumb-${stamp}.${ext}`;
        const thumbBlob = new Blob([await thumbFile.arrayBuffer()], { type: thumbMime });
        const { error: uploadError } = await supabase.storage
          .from(GAME_THUMBNAILS_BUCKET)
          .upload(path, thumbBlob, {
            contentType: thumbMime,
            cacheControl: "3600",
            upsert: false,
          });
        if (uploadError) throw new Error(`Gagal mengunggah thumbnail: ${uploadError.message}`);
        uploaded.push({ bucket: GAME_THUMBNAILS_BUCKET, path });
        newThumbUrl = supabase.storage.from(GAME_THUMBNAILS_BUCKET).getPublicUrl(path).data
          .publicUrl;
      }

      // 4) Simpan metadata ke tabel games.
      const ratingValue = Math.round(ratingNumber * 10) / 10;

      if (initial) {
        // play_count, created_at tidak disentuh → tidak pernah direset.
        const update: GameUpdate = {
          title: cleanTitle,
          slug: cleanSlug,
          creator: cleanCreator,
          description: cleanDescription,
          genre,
          mode,
          rating: ratingValue,
          is_featured: isFeatured,
          is_published: isPublished,
        };
        if (newHtmlUrl) update.html_url = newHtmlUrl;
        if (newThumbUrl) update.thumbnail_url = newThumbUrl;
        else if (removeThumb) update.thumbnail_url = null;
        if (resetHighScore) {
          update.high_score = null;
          update.high_score_holder = null;
          update.high_score_at = null;
        }

        const { error: updateError } = await supabase
          .from("games")
          .update(update)
          .eq("id", initial.id);
        if (updateError) throw new Error(describeDbError(updateError, "memperbarui"));
      } else {
        if (!newHtmlUrl) throw new Error("File game (.html) wajib diunggah.");
        const insert: GameInsert = {
          id,
          title: cleanTitle,
          slug: cleanSlug,
          creator: cleanCreator,
          description: cleanDescription,
          genre,
          mode,
          html_url: newHtmlUrl,
          thumbnail_url: newThumbUrl,
          is_featured: isFeatured,
          is_published: isPublished,
          rating: ratingValue,
        };
        const { error: insertError } = await supabase.from("games").insert(insert);
        if (insertError) throw new Error(describeDbError(insertError, "menyimpan"));
      }

      // 5) Setelah DB sukses, hapus file lama yang sudah diganti (best-effort).
      if (initial) {
        if (newHtmlUrl && initial.html_url) {
          void removeStorageObjectByUrl(supabase, GAME_FILES_BUCKET, initial.html_url);
        }
        if ((newThumbUrl || removeThumb) && initial.thumbnail_url) {
          void removeStorageObjectByUrl(supabase, GAME_THUMBNAILS_BUCKET, initial.thumbnail_url);
        }
      }

      onSaved(
        initial
          ? `"${cleanTitle}" berhasil diperbarui.`
          : `"${cleanTitle}" berhasil ditambahkan.`,
      );
    } catch (err) {
      // Rollback file baru yang terlanjur diunggah.
      for (const item of uploaded) {
        try {
          await supabase.storage.from(item.bucket).remove([item.path]);
        } catch {
          /* ignore */
        }
      }
      setSubmitError(err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.");
      setSaving(false);
    }
  };

  // ---- Class helpers ----
  const htmlDropCls = `mt-2 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
    fieldErrors.html
      ? "border-neon-pink bg-neon-pink/[0.04]"
      : dragTarget === "html"
        ? "border-neon-cyan bg-neon-cyan/10"
        : "border-neon-cyan/50 bg-neon-cyan/[0.04] hover:border-neon-cyan hover:bg-neon-cyan/10"
  }`;

  const thumbDropCls = `flex cursor-pointer items-center gap-2.5 rounded-xl border-2 border-dashed px-3 py-2.5 transition-colors ${
    fieldErrors.thumb
      ? "border-neon-pink bg-neon-pink/[0.04]"
      : dragTarget === "thumb"
        ? "border-neon-cyan bg-neon-cyan/10"
        : "border-neon-cyan/40 bg-neon-cyan/[0.03] hover:border-neon-cyan hover:bg-neon-cyan/10"
  }`;

  const inputCls = (key: keyof FieldErrors) =>
    `field-input ${fieldErrors[key] ? "field-input-error" : ""}`;

  const hasCurrentThumb = Boolean(initial?.thumbnail_url) && !removeThumb;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/75 p-2 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-form-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className="modal-in flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-[1.5px] border-stroke bg-[#0f1130] shadow-[0_30px_80px_rgba(0,0,0,0.6)] sm:max-h-[calc(100dvh-3rem)]">
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
          {/* Header */}
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <h2
                id="game-form-title"
                className="font-display text-lg font-bold text-white sm:text-xl"
              >
                {initial ? "Edit Game" : "Tambah Game Baru"}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-tmuted">
                {initial
                  ? "Perbarui metadata atau ganti file game. Play count & tanggal upload tidak direset."
                  : "Unggah file .html dan lengkapi metadata game."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="Tutup form"
              className="btn-arcade -mr-1 shrink-0 rounded-lg p-2 text-tmuted transition-colors hover:bg-panel-hover hover:text-white"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          {/* Body (scroll) */}
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-6">
            {/* ---- File Game (.html) ---- */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="field-label mb-0">
                  File Game (.html){" "}
                  {!initial && (
                    <span className="text-neon-pink" aria-hidden="true">
                      *
                    </span>
                  )}
                </span>
                <span className="text-[11px] text-tmuted">
                  {initial ? "Opsional saat edit · Maks 5 MB" : "Wajib · Maks 5 MB"}
                </span>
              </div>

              {initial && (
                <p className="mt-2 text-xs leading-relaxed text-tmuted">
                  File saat ini:{" "}
                  <a
                    href={initial.html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-neon-cyan underline decoration-neon-cyan/40 underline-offset-2 hover:text-white"
                  >
                    lihat file HTML
                  </a>
                  . Biarkan kosong jika tidak ingin mengganti file.
                </p>
              )}

              <label
                className={htmlDropCls}
                onDragOver={handleDragOver("html")}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop("html")}
              >
                <input
                  ref={htmlInputRef}
                  type="file"
                  accept=".html,.htm,text/html"
                  className="sr-only"
                  disabled={saving}
                  onChange={(event) => {
                    acceptHtml(event.target.files?.[0]);
                    // reset agar memilih file yang sama tetap memicu onChange
                    event.target.value = "";
                  }}
                />
                {htmlFile ? (
                  <>
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-neon-lime/40 bg-neon-lime/10">
                      <FileCode2 size={20} className="text-neon-lime" aria-hidden="true" />
                    </span>
                    <span className="max-w-full break-all text-sm font-semibold text-white">
                      {htmlFile.name}
                    </span>
                    <span className="text-xs text-tmuted">
                      {formatBytes(htmlFile.size)} · klik atau tarik file lain untuk mengganti
                    </span>
                  </>
                ) : (
                  <>
                    <UploadCloud size={26} className="text-neon-cyan" aria-hidden="true" />
                    <span className="text-sm text-tsecondary">
                      <span className="font-semibold text-white">
                        Tarik &amp; lepas file .html di sini
                      </span>
                      , atau{" "}
                      <span className="text-neon-cyan underline underline-offset-2">
                        klik untuk memilih
                      </span>
                    </span>
                    <span className="text-[11px] text-tmuted">
                      {initial
                        ? "Kosongkan jika tidak mengganti file game"
                        : "Hanya file .html, maksimal 5 MB"}
                    </span>
                  </>
                )}
              </label>
              <FieldError message={fieldErrors.html} />
            </div>

            {/* ---- Thumbnail ---- */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="field-label mb-0">
                  Thumbnail (.png / .jpg / .webp) — opsional
                </span>
                <span className="hidden text-[11px] text-tmuted sm:inline">
                  Maks 5 MB · 16:9 disarankan
                </span>
              </div>

              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                {/* Preview */}
                <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg border border-stroke bg-void sm:w-40">
                  {thumbPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumbPreviewUrl}
                      alt="Preview thumbnail baru"
                      className="h-full w-full object-cover"
                    />
                  ) : hasCurrentThumb && initial ? (
                    <GameThumb
                      src={initial.thumbnail_url}
                      title={initial.title}
                      seed={initial.slug}
                      className="h-full w-full"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center px-2 text-center text-[11px] leading-relaxed text-tmuted">
                      {removeThumb && initial?.thumbnail_url
                        ? "Thumbnail akan dihapus saat disimpan."
                        : "Tanpa thumbnail — gradient placeholder otomatis."}
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <label
                    className={thumbDropCls}
                    onDragOver={handleDragOver("thumb")}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop("thumb")}
                  >
                    <input
                      ref={thumbInputRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                      className="sr-only"
                      disabled={saving}
                      onChange={(event) => {
                        acceptThumb(event.target.files?.[0]);
                        event.target.value = "";
                      }}
                    />
                    <UploadCloud size={18} className="shrink-0 text-neon-cyan" aria-hidden="true" />
                    <span className="min-w-0 flex-1 text-left text-xs leading-relaxed">
                      {thumbFile ? (
                        <>
                          <span className="break-all font-semibold text-white">
                            {thumbFile.name}
                          </span>{" "}
                          <span className="text-tmuted">· {formatBytes(thumbFile.size)}</span>
                        </>
                      ) : (
                        <>
                          <span className="font-semibold text-white">Tarik &amp; lepas</span> atau{" "}
                          <span className="text-neon-cyan underline underline-offset-2">
                            klik untuk memilih
                          </span>{" "}
                          gambar thumbnail
                        </>
                      )}
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    {thumbFile && (
                      <button
                        type="button"
                        onClick={() => setThumbFile(null)}
                        disabled={saving}
                        className="rounded-md px-2 py-1 text-xs font-semibold text-tsecondary underline decoration-tmuted/50 underline-offset-4 transition-colors hover:text-white"
                      >
                        Batalkan pilihan
                      </button>
                    )}
                    {!thumbFile && initial?.thumbnail_url && !removeThumb && (
                      <button
                        type="button"
                        onClick={() => setRemoveThumb(true)}
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-tsecondary transition-colors hover:text-neon-pink"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Hapus thumbnail
                      </button>
                    )}
                    {!thumbFile && initial?.thumbnail_url && removeThumb && (
                      <button
                        type="button"
                        onClick={() => setRemoveThumb(false)}
                        disabled={saving}
                        className="rounded-md px-2 py-1 text-xs font-semibold text-neon-cyan underline decoration-neon-cyan/40 underline-offset-4 hover:text-white"
                      >
                        Batalkan hapus thumbnail
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <FieldError message={fieldErrors.thumb} />
            </div>

            {/* ---- Metadata ---- */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="gf-title" className="field-label">
                  Judul Game{" "}
                  <span className="text-neon-pink" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="gf-title"
                  type="text"
                  maxLength={100}
                  value={title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder="Contoh: Dr. Puzzle Duo"
                  disabled={saving}
                  className={inputCls("title")}
                />
                <FieldError message={fieldErrors.title} />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="gf-slug" className="field-label">
                  Slug{" "}
                  <span className="text-neon-pink" aria-hidden="true">
                    *
                  </span>
                </label>
                <div
                  className={`flex items-stretch overflow-hidden rounded-[10px] border-[1.5px] bg-void transition focus-within:shadow-[0_0_0_3px_rgba(34,211,238,0.12)] ${
                    fieldErrors.slug
                      ? "border-neon-pink"
                      : "border-stroke focus-within:border-neon-cyan"
                  }`}
                >
                  <span className="flex select-none items-center border-r border-stroke bg-panel px-3 font-mono text-xs text-tmuted">
                    /play/
                  </span>
                  <input
                    id="gf-slug"
                    type="text"
                    maxLength={120}
                    value={slug}
                    onChange={(event) => handleSlugChange(event.target.value)}
                    placeholder="dr-puzzle-duo"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={saving}
                    className="w-full bg-transparent px-3 py-2.5 font-mono text-sm text-white outline-none placeholder:text-tmuted disabled:opacity-60"
                  />
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-tmuted">
                  Otomatis dari judul; bisa diubah manual. Huruf kecil, angka, dan tanda hubung (-).
                </p>
                <FieldError message={fieldErrors.slug} />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="gf-description" className="field-label">
                    Deskripsi Singkat{" "}
                    <span className="text-neon-pink" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <span className="text-[11px] text-tmuted">{description.length}/500</span>
                </div>
                <textarea
                  id="gf-description"
                  rows={3}
                  maxLength={500}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    clearFieldError("description");
                  }}
                  placeholder="Ceritakan singkat cara main dan daya tarik game ini..."
                  disabled={saving}
                  className={`${inputCls("description")} resize-y`}
                />
                <FieldError message={fieldErrors.description} />
              </div>

              <div>
                <label htmlFor="gf-creator" className="field-label">
                  Pembuat (Creator)
                </label>
                <input
                  id="gf-creator"
                  type="text"
                  maxLength={60}
                  value={creator}
                  onChange={(event) => {
                    setCreator(event.target.value);
                    clearFieldError("creator");
                  }}
                  placeholder="Dangerryous"
                  disabled={saving}
                  className={inputCls("creator")}
                />
                <FieldError message={fieldErrors.creator} />
              </div>

              <div>
                <label htmlFor="gf-rating" className="field-label">
                  Rating (0–5)
                </label>
                <div className="relative">
                  <Star
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neon-yellow"
                  />
                  <input
                    id="gf-rating"
                    type="number"
                    min={0}
                    max={5}
                    step={0.1}
                    inputMode="decimal"
                    value={rating}
                    onChange={(event) => {
                      setRating(event.target.value);
                      clearFieldError("rating");
                    }}
                    placeholder="0.0"
                    disabled={saving}
                    className={`${inputCls("rating")} pl-9`}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-tmuted">
                  Isi 0 jika belum ada rating (tampil “Unrated”).
                </p>
                <FieldError message={fieldErrors.rating} />
              </div>

              <div>
                <label htmlFor="gf-genre" className="field-label">
                  Genre / Kategori{" "}
                  <span className="text-neon-pink" aria-hidden="true">
                    *
                  </span>
                </label>
                <select
                  id="gf-genre"
                  value={genre}
                  onChange={(event) => setGenre(event.target.value)}
                  disabled={saving}
                  className="field-input cursor-pointer"
                >
                  {GENRES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="gf-mode" className="field-label">
                  Mode Permainan{" "}
                  <span className="text-neon-pink" aria-hidden="true">
                    *
                  </span>
                </label>
                <select
                  id="gf-mode"
                  value={mode}
                  onChange={(event) => setMode(event.target.value)}
                  disabled={saving}
                  className="field-input cursor-pointer"
                >
                  {MODES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* ---- Featured + Publish ---- */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] p-3.5 transition-colors ${
                  isFeatured
                    ? "border-neon-yellow/60 bg-neon-yellow/[0.07]"
                    : "border-stroke bg-void hover:border-neon-yellow/40"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(event) => setIsFeatured(event.target.checked)}
                  disabled={saving}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#FFC700]"
                />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 font-display text-sm font-bold text-white">
                    <Star
                      size={14}
                      aria-hidden="true"
                      className={isFeatured ? "fill-neon-yellow text-neon-yellow" : "text-tmuted"}
                    />
                    Featured Game
                  </span>
                  <span className="mt-1 block text-[11px] leading-relaxed text-tmuted">
                    Tampil di slot unggulan Landing Page. Hanya ada satu game unggulan — mencentang
                    ini otomatis melepas unggulan lain.
                  </span>
                </span>
              </label>

              <div
                className={`rounded-xl border-[1.5px] p-3.5 transition-colors ${
                  isPublished
                    ? "border-neon-lime/45 bg-neon-lime/[0.05]"
                    : "border-neon-orange/50 bg-neon-orange/[0.06]"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-white">Status Publish</p>
                    <p
                      className={`mt-0.5 text-xs font-semibold ${
                        isPublished ? "text-neon-lime" : "text-neon-orange"
                      }`}
                    >
                      {isPublished
                        ? "Publik — terlihat di arcade"
                        : "Draft — hanya terlihat di admin"}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPublished}
                    aria-label="Toggle status publish"
                    onClick={() => setIsPublished((value) => !value)}
                    disabled={saving}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                      isPublished
                        ? "border-neon-lime/60 bg-neon-lime/25"
                        : "border-neon-orange/60 bg-neon-orange/20"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full shadow transition-transform ${
                        isPublished
                          ? "translate-x-[22px] bg-neon-lime"
                          : "translate-x-[3px] bg-neon-orange"
                      }`}
                    />
                  </button>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-tmuted">
                  Draft tidak tampil di halaman publik dan tidak bisa dimainkan lewat /play/:slug.
                </p>
              </div>
            </div>

            {/* ---- High score (edit) ---- */}
            {initial && (
              <div className="rounded-xl border-[1.5px] border-stroke bg-void/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-white">
                      High Score &amp; Leaderboard
                    </p>
                    {hasHighScore ? (
                      <p className="mt-0.5 text-xs text-tsecondary">
                        Saat ini:{" "}
                        <span className="font-semibold text-neon-yellow">
                          {Number(initial?.high_score ?? 0).toLocaleString("id-ID")}
                        </span>{" "}
                        oleh{" "}
                        <span className="font-semibold text-white">
                          {initial?.high_score_holder || "—"}
                        </span>
                        . Pemain baru bisa mengalahkannya dengan skor lebih tinggi.
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs text-tmuted">
                        Belum ada high score. Pemain pertama yang mengirim skor akan langsung
                        tercatat di leaderboard.
                      </p>
                    )}
                  </div>
                  {hasHighScore && (
                    <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold text-tsecondary">
                      <input
                        type="checkbox"
                        checked={resetHighScore}
                        onChange={(event) => setResetHighScore(event.target.checked)}
                        disabled={saving}
                        className="h-4 w-4 cursor-pointer accent-[#EC1C7A]"
                      />
                      Reset high score saat disimpan
                    </label>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="shrink-0 border-t border-line bg-[#0f1130] px-5 py-4 sm:px-6">
            {submitError && (
              <div
                role="alert"
                className="mb-3 flex items-start gap-2.5 rounded-lg border border-neon-pink/50 bg-neon-pink/10 px-3.5 py-3 text-sm leading-relaxed text-[#ffd3e4]"
              >
                <TriangleAlert
                  size={17}
                  className="mt-0.5 shrink-0 text-neon-pink"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            )}
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
              <button type="button" onClick={onClose} disabled={saving} className={BTN_SECONDARY}>
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-arcade inline-flex items-center justify-center gap-2 rounded-[10px] bg-neon-pink px-5 py-2.5 font-display text-sm font-bold uppercase tracking-[0.08em] text-white shadow-[0_0_20px_rgba(236,28,122,0.28)] hover:bg-[#ff2f8c]"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Check size={16} aria-hidden="true" />
                )}
                {saving ? "Menyimpan..." : initial ? "Simpan Perubahan" : "Tambah Game"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#ff8fb8]">{message}</p>;
}
