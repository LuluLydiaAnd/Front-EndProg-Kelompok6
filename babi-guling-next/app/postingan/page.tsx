"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import InteractionButtons from "@/components/InteractionButtons";

type KategoriPostingan =
  | "Promotions"
  | "Reccomendation"
  | "Informations"
  | "Other";

type PostinganItem = {
  id: number;
  title: string;
  description: string;
  image: string;
  kategori?: KategoriPostingan;
  createdAt?: string;
  _count?: { likes: number; komentar: number };
};

const filterKategori: { value: "ALL" | KategoriPostingan; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "Informations", label: "Informasi" },
  { value: "Reccomendation", label: "Rekomendasi" },
  { value: "Promotions", label: "Promosi" },
  { value: "Other", label: "Lainnya" },
];

function labelKategori(kategori?: string) {
  const found = filterKategori.find((item) => item.value === kategori);
  return found?.label || "Informasi";
}

// menampilkan halaman artikel postingan
export default function PostinganPage() {
  const [items, setItems] = useState<PostinganItem[]>([]);
  const [selectedKategori, setSelectedKategori] = useState<"ALL" | KategoriPostingan>("ALL");
  const [loading, setLoading] = useState(true);
  const [activePost, setActivePost] = useState<PostinganItem | null>(null);



  useEffect(() => {
    async function getPostingan() {
      try {
        const res = await fetch("/api/konten?jenis=postingan", {
          cache: "no-store",
        });
        if (res.ok) {
          const data: PostinganItem[] = await res.json();
          setItems(data);
        }
      } catch (err) {
        console.error("Gagal memuat postingan:", err);
      } finally {
        setLoading(false);
      }
    }

    getPostingan();
  }, []);

  const filteredItems =
    selectedKategori === "ALL"
      ? items
      : items.filter((item) => (item.kategori || "Informations") === selectedKategori);

  return (
    <main className="container py-5">
      <div className="text-center mb-4">
        <h1 className="fw-bold">Postingan & Informasi Babi Guling</h1>
        <p className="text-secondary">
          Pilih kategori di bawah untuk melihat informasi, rekomendasi, atau promosi terbaru.
        </p>
      </div>

      {/* Tombol Filter Kategori */}
      <div className="d-flex flex-wrap justify-content-center gap-2 mb-4">
        {filterKategori.map((kat) => (
          <button
            key={kat.value}
            type="button"
            onClick={() => setSelectedKategori(kat.value)}
            className={`btn btn-sm ${
              selectedKategori === kat.value ? "btn-danger" : "btn-outline-secondary"
            }`}
          >
            {kat.label}
          </button>
        ))}
      </div>

      {/* Daftar Postingan */}
      {loading ? (
        <p className="text-center text-secondary">Memuat postingan...</p>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-5">
          <h4>Belum Ada Postingan</h4>
          <p className="text-secondary">Belum ada postingan pada kategori ini.</p>
        </div>
      ) : (
        <div className="row g-4">
          {filteredItems.map((item) => (
            <div className="col-12 col-md-6 col-lg-4" key={item.id}>
              <div className="card h-100 shadow-sm">
                {item.image && (
                  <Image
                    src={item.image}
                    alt={item.title}
                    width={600}
                    height={360}
                    className="card-img-top"
                    style={{ height: "200px", objectFit: "cover" }}
                    unoptimized
                  />
                )}
                <div className="card-body d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-warning text-dark">
                      {labelKategori(item.kategori)}
                    </span>
                 {item.createdAt && (
                      <small className="text-secondary">
                        {new Date(item.createdAt).toLocaleDateString("id-ID")}
                      </small>
                    )}
                  </div>
                  <h5 className="card-title fw-bold">{item.title}</h5>
                  <p
                    className="card-text text-secondary flex-grow-1"
                    style={{
                      display: "-webkit-box",
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {item.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActivePost(item)}
                    className="btn btn-sm btn-outline-danger mt-2 align-self-start"
                  >
                    Baca Selengkapnya
                  </button>

                  {/* like, komentar, dan favorit dari fitur user */}
                  <div className="mt-3">
                    <InteractionButtons
                      target={{ kontenId: item.id }}
                      likeCount={item._count?.likes ?? 0}
                      commentCount={item._count?.komentar ?? 0}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Popup / Modal Baca Selengkapnya */}
      {activePost && (
        <div
          onClick={() => setActivePost(null)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.65)",
            zIndex: 1050,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-dark rounded shadow-lg p-4"
            style={{ maxWidth: "680px", width: "100%", maxHeight: "85vh", overflowY: "auto" }}
          >
            <div className="d-flex justify-content-between align-items-center mb-3">
              <span className="badge bg-warning text-dark">
                {labelKategori(activePost.kategori)}
              </span>
              <button
                type="button"
                className="btn-close"
                onClick={() => setActivePost(null)}
                aria-label="Tutup"
              />
            </div>
            {activePost.image && (
              <Image
                src={activePost.image}
                alt={activePost.title}
                width={680}
                height={380}
                className="w-100 rounded mb-3"
                style={{ maxHeight: "320px", objectFit: "cover" }}
                unoptimized
              />
            )}
            <h3 className="fw-bold mb-1">{activePost.title}</h3>
            {activePost.createdAt && (
              <small className="text-secondary d-block mb-3">
                Diposting pada{" "}
                {new Date(activePost.createdAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </small>
            )}
            <p style={{ whiteSpace: "pre-line" }}>{activePost.description}</p>
            <div className="text-end mt-3">
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setActivePost(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}