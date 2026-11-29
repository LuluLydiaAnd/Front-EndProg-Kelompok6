import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type Jenis = "galeri" | "postingan" | "resto";

const daftarKategori = [
  "Promotions",
  "Reccomendation",
  "Informations",
  "Other",
] as const;

type KategoriPostingan = (typeof daftarKategori)[number];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

function validasiKategori(kategori: string): kategori is KategoriPostingan {
  return daftarKategori.includes(kategori as KategoriPostingan);
}

// Validasi + ubah foto ke Base64 Data URL (aman untuk lokal & Vercel)
async function fileToDataUrl(file: File): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Format foto harus JPG, PNG, atau WebP.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Ukuran foto maksimal 5 MB.");
  }
  if (file.size === 0) {
    throw new Error("File foto kosong.");
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  return `data:${file.type};base64,${buffer.toString("base64")}`;
}

// GET: Ambil daftar konten (termasuk jumlah likes & komentar)
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const jenis = searchParams.get("jenis") as Jenis | null;
    const kategoriParam = searchParams.get("kategori");
    const kategori =
      kategoriParam && validasiKategori(kategoriParam) ? kategoriParam : null;

    const data = await prisma.konten.findMany({
      where: {
        ...(jenis ? { jenis } : {}),
        ...(kategori ? { kategori } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { likes: true, komentar: true } },
      },
    });

    return NextResponse.json(data);
  } catch (error) {
    console.error("GET Error:", error);
    return NextResponse.json(
      { message: "Gagal mengambil data" },
      { status: 500 }
    );
  }
}

// POST: Tambah konten/postingan baru
export async function POST(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const jenisUrl = (searchParams.get("jenis") as Jenis) || "postingan";
    const contentType = req.headers.get("content-type") || "";

    let title = "";
    let description = "";
    let image = "";
    let jenis: Jenis = jenisUrl;
    let kategori: KategoriPostingan = "Informations";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      title = String(formData.get("title") || "").trim();
      description = String(formData.get("description") || "").trim();

      const katForm = String(formData.get("kategori") || "");
      if (validasiKategori(katForm)) kategori = katForm;

      const imageFile = formData.get("imageFile");
      if (imageFile && typeof imageFile !== "string" && imageFile.size > 0) {
        image = await fileToDataUrl(imageFile);
      }
    } else {
      const body = await req.json();
      title = String(body.title || "").trim();
      description = String(body.description || "").trim();
      image = String(body.image || "");
      jenis = (body.jenis as Jenis) || jenisUrl;
      if (typeof body.kategori === "string" && validasiKategori(body.kategori)) {
        kategori = body.kategori;
      }
    }

    if (!title || !description) {
      return NextResponse.json(
        { message: "Judul dan deskripsi wajib diisi" },
        { status: 400 }
      );
    }

    const baru = await prisma.konten.create({
      data: {
        title,
        description,
        image,
        jenis,
        kategori,
      },
    });

    return NextResponse.json(baru, { status: 201 });
  } catch (error) {
    console.error("POST Error:", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Gagal menyimpan data",
      },
      { status: 500 }
    );
  }
}

// PUT: Edit konten/postingan berdasarkan ID
export async function PUT(req: Request) {
  try {
    const contentType = req.headers.get("content-type") || "";

    let id = 0;
    let title = "";
    let description = "";
    let image: string | undefined = undefined;
    let kategori: KategoriPostingan | undefined = undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      id = Number(formData.get("id"));
      title = String(formData.get("title") || "").trim();
      description = String(formData.get("description") || "").trim();

      const katForm = formData.get("kategori");
      if (typeof katForm === "string" && validasiKategori(katForm)) {
        kategori = katForm;
      }

      const imageFile = formData.get("imageFile");
      if (imageFile && typeof imageFile !== "string" && imageFile.size > 0) {
        image = await fileToDataUrl(imageFile);
      }
    } else {
      const body = await req.json();
      id = Number(body.id);
      title = String(body.title || "").trim();
      description = String(body.description || "").trim();
      if (body.image !== undefined) image = String(body.image);
      if (typeof body.kategori === "string" && validasiKategori(body.kategori)) {
        kategori = body.kategori;
      }
    }

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    if (!title || !description) {
      return NextResponse.json(
        { message: "Judul dan deskripsi wajib diisi" },
        { status: 400 }
      );
    }

    const updated = await prisma.konten.update({
      where: { id },
      data: {
        title,
        description,
        ...(image !== undefined ? { image } : {}),
        ...(kategori !== undefined ? { kategori } : {}),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT Error:", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Gagal memperbarui data",
      },
      { status: 500 }
    );
  }
}

// DELETE: Hapus konten/postingan berdasarkan ID (query ?id= atau JSON body { id })
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    let id = Number(searchParams.get("id"));

    if (!id) {
      const body = await req.json();
      id = Number(body.id);
    }

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "ID wajib disertakan" },
        { status: 400 }
      );
    }

    await prisma.konten.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Berhasil dihapus" });
  } catch (error) {
    console.error("DELETE Error:", error);
    return NextResponse.json(
      { message: "Gagal menghapus data" },
      { status: 500 }
    );
  }
}