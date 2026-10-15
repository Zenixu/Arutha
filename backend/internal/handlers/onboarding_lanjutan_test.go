package handlers

import (
	"strings"
	"testing"

	"github.com/aruthtale/arutha/backend/internal/models"
)

// Lima pertanyaan lanjutan adalah janji yang ditampilkan di bilah kemajuan
// ("pertanyaan 11 dari 15"). Bila bank cadangannya cacat, pengguna baru
// kehilangan lima soal terakhir tanpa ada yang menyadarinya — jadi bentuknya
// diperiksa di sini, bukan hanya kehadirannya.
func TestPertanyaanLanjutanBawaanLengkap(t *testing.T) {
	if len(pertanyaanLanjutanBawaan) != 5 {
		t.Fatalf("bank cadangan harus 5 pertanyaan, ditemukan %d", len(pertanyaanLanjutanBawaan))
	}

	teksTerpakai := map[string]bool{}
	for i, q := range pertanyaanLanjutanBawaan {
		if ingin := "f" + string(rune('1'+i)); q.ID != ingin {
			t.Errorf("pertanyaan ke-%d ber-id %q, seharusnya %q", i+1, q.ID, ingin)
		}
		if len([]rune(q.Text)) < 12 {
			t.Errorf("%s: teks pertanyaan terlalu pendek: %q", q.ID, q.Text)
		}
		if !q.Bebas {
			t.Errorf("%s: pertanyaan lanjutan harus boleh dijawab dengan tulisan sendiri", q.ID)
		}
		if len(q.Options) != 3 {
			t.Errorf("%s: harus 3 pilihan, ditemukan %d", q.ID, len(q.Options))
		}
		if teksTerpakai[q.Text] {
			t.Errorf("%s: teks pertanyaan kembar", q.ID)
		}
		teksTerpakai[q.Text] = true

		labelTerpakai := map[string]bool{}
		for _, o := range q.Options {
			// Nilai jawaban = labelnya sendiri (lihat bacaPertanyaanLanjutan),
			// jadi keduanya harus sama supaya jawaban yang tersimpan terbaca.
			if o.Value != o.Label {
				t.Errorf("%s: value %q tidak sama dengan label %q", q.ID, o.Value, o.Label)
			}
			if labelTerpakai[o.Label] {
				t.Errorf("%s: label pilihan kembar: %q", q.ID, o.Label)
			}
			labelTerpakai[o.Label] = true
		}
	}
}

// bacaPertanyaanLanjutan adalah satu-satunya pagar antara keluaran model dan
// layar pengguna baru. Uji ini memastikan ia menolak yang cacat dan menerima
// yang benar — termasuk keluaran yang dibungkus pagar kode, yang sering
// ditulis model walau sudah dilarang.
func TestBacaPertanyaanLanjutan(t *testing.T) {
	sah := `{"questions":[
		{"text":"Apa yang paling mengganggumu belakangan ini?","hint":"Jawab sejujurnya.","options":[{"value":"Kurang tidur","label":"Kurang tidur"},{"value":"Pekerjaan menumpuk","label":"Pekerjaan menumpuk"},{"value":"Uang menipis","label":"Uang menipis"}]},
		{"text":"Kalau ada satu jam bebas, kamu akan memakainya untuk apa?","options":[{"value":"Berolahraga","label":"Berolahraga"},{"value":"Membaca","label":"Membaca"},{"value":"Bertemu teman","label":"Bertemu teman"}]},
		{"text":"Hal apa yang membuatmu bangga pada dirimu sendiri?","options":[{"value":"Konsisten","label":"Konsisten"},{"value":"Berani mencoba","label":"Berani mencoba"},{"value":"Membantu orang","label":"Membantu orang"}]},
		{"text":"Apa yang paling ingin kamu mengerti tahun ini?","options":[{"value":"Diri sendiri","label":"Diri sendiri"},{"value":"Bidang kerja","label":"Bidang kerja"},{"value":"Orang lain","label":"Orang lain"}]},
		{"text":"Kepada siapa kamu ingin lebih hadir?","options":[{"value":"Keluarga","label":"Keluarga"},{"value":"Sahabat","label":"Sahabat"},{"value":"Rekan kerja","label":"Rekan kerja"}]}
	]}`

	lima, ok := bacaPertanyaanLanjutan(sah)
	if !ok {
		t.Fatal("keluaran yang sah seharusnya diterima")
	}
	if len(lima) != 5 {
		t.Fatalf("seharusnya 5 pertanyaan, ditemukan %d", len(lima))
	}
	for i, q := range lima {
		if ingin := "f" + string(rune('1'+i)); q.ID != ingin {
			t.Errorf("id ke-%d = %q, seharusnya %q (id model tidak boleh dipakai apa adanya)", i+1, q.ID, ingin)
		}
		if !q.Bebas || len(q.Options) != 3 {
			t.Errorf("%s: bentuknya tidak lengkap: bebas=%v pilihan=%d", q.ID, q.Bebas, len(q.Options))
		}
	}

	// Pagar kode sering ditulis model walau sudah dilarang.
	if _, ok := bacaPertanyaanLanjutan("```json\n" + sah + "\n```"); !ok {
		t.Error("keluaran yang dibungkus pagar kode seharusnya tetap diterima")
	}

	cacat := map[string]string{
		"bukan JSON":            "maaf, saya tidak bisa membantu",
		"JSON tanpa pertanyaan": `{"questions":[]}`,
		"kurang dari lima":      `{"questions":[{"text":"Hanya satu pertanyaan di sini?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]}]}`,
		"pilihan kembar": `{"questions":[
			{"text":"Pertanyaan yang cukup panjang ini?","options":[{"value":"Sama","label":"Sama"},{"value":"Sama","label":"Sama"},{"value":"Beda","label":"Beda"}]},
			{"text":"Pertanyaan kedua yang panjang juga?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]},
			{"text":"Pertanyaan ketiga yang panjang juga?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]},
			{"text":"Pertanyaan keempat yang panjang juga?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]},
			{"text":"Pertanyaan kelima yang panjang juga?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]}
		]}`,
		"teks terlalu pendek": `{"questions":[
			{"text":"Hah?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]},
			{"text":"Pertanyaan kedua yang panjang juga?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]},
			{"text":"Pertanyaan ketiga yang panjang juga?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]},
			{"text":"Pertanyaan keempat yang panjang juga?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]},
			{"text":"Pertanyaan kelima yang panjang juga?","options":[{"value":"A","label":"A"},{"value":"B","label":"B"},{"value":"C","label":"C"}]}
		]}`,
	}
	for nama, isi := range cacat {
		if lima, ok := bacaPertanyaanLanjutan(isi); ok {
			t.Errorf("%s: seharusnya ditolak, tetapi diterima %d pertanyaan", nama, len(lima))
		}
	}
}

func TestRapikanJawaban(t *testing.T) {
	hasil := rapikanJawaban([]models.OnboardingAnswer{
		{QuestionID: " q1 ", Answer: " e "},
		{QuestionID: "q2", Answer: ""},          // kosong → dibuang
		{QuestionID: "", Answer: "hantu"},       // tanpa id → dibuang
		{QuestionID: "f1", Answer: "  menepi "}, // jawaban soal lanjutan
	}, 300)

	if len(hasil) != 2 {
		t.Fatalf("seharusnya 2 jawaban tersisa, ditemukan %d: %v", len(hasil), hasil)
	}
	if hasil["q1"] != "e" || hasil["f1"] != "menepi" {
		t.Errorf("jawaban tidak dirapikan: %v", hasil)
	}

	panjang := rapikanJawaban([]models.OnboardingAnswer{
		{QuestionID: "q1", Answer: strings.Repeat("a", 400)},
	}, 300)
	if len([]rune(panjang["q1"])) != 300 {
		t.Errorf("jawaban panjang tidak dipotong pada 300 huruf, ditemukan %d", len([]rune(panjang["q1"])))
	}
}

// Jawaban soal lanjutan tidak boleh dianggap jawaban baku: ia tidak dipetakan
// ke kode sifat, tetapi tetap harus ikut dikirim ke AI dan ikut disimpan.
func TestJawabanTambahan(t *testing.T) {
	jawaban := map[string]string{
		"q1": "e",
		"q2": "i",
		"f2": "Bergerak rutin",
		"f1": "Menepi sebentar",
	}

	lanjutan := jawabanTambahan(jawaban)
	if len(lanjutan) != 2 || lanjutan[0] != "f1" || lanjutan[1] != "f2" {
		t.Fatalf("jawabanTambahan = %v, seharusnya [f1 f2] berurutan", lanjutan)
	}

	// f2 ditulis lebih dulu di map, tetapi urutannya harus tetap f1 lalu f2 —
	// kalau tidak, kunci cache analisis berubah-ubah untuk jawaban yang sama.
	if lanjutan[0] != "f1" {
		t.Errorf("urutan tidak tetap: %v", lanjutan)
	}

	teks := daftarJawaban(jawaban)
	if !strings.Contains(teks, "Menepi sebentar") || !strings.Contains(teks, "Bergerak rutin") {
		t.Errorf("jawaban soal lanjutan tidak ikut ke prompt analisis:\n%s", teks)
	}
	if !strings.Contains(teks, "q1") && !strings.Contains(teks, "Akhir pekan") {
		t.Errorf("jawaban baku hilang dari prompt:\n%s", teks)
	}

	// Dua pengguna dengan 10 jawaban sama tetapi soal lanjutan berbeda tidak
	// boleh berbagi cache.
	sama := map[string]string{"q1": "e", "f1": "Menepi sebentar"}
	beda := map[string]string{"q1": "e", "f1": "Menuliskannya"}
	if kunciJawaban("Rangga", "leo", sama) == kunciJawaban("Rangga", "leo", beda) {
		t.Error("kunci cache analisis tidak membedakan jawaban soal lanjutan")
	}
}

func TestJawabanOnboardingIkutSimpanLanjutan(t *testing.T) {
	daftar := jawabanOnboarding(pertanyaanOnboarding, map[string]string{
		"q1": "e",
		"f1": "Menepi sebentar",
	})

	adaLanjutan := false
	for _, item := range daftar {
		if item["pertanyaan"] == "f1" && item["jawaban"] == "Menepi sebentar" {
			adaLanjutan = true
		}
	}
	if !adaLanjutan {
		t.Errorf("jawaban soal lanjutan tidak ikut disimpan: %v", daftar)
	}
}
