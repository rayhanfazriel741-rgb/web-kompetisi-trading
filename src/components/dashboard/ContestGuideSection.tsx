import React, { useState } from 'react';
import { CheckCircle2, Smartphone, X, ZoomIn } from 'lucide-react';

interface GuideStep {
  step: string;
  title: string;
  desc: string;
  image: string;
}

export const ContestGuideSection: React.FC = () => {
  const [device, setDevice] = useState<'ios' | 'android'>('ios');
  const [zoomedStep, setZoomedStep] = useState<GuideStep | null>(null);

  const iosSteps: GuideStep[] = [
    {
      step: '01',
      title: 'Klik akun MT5',
      desc: 'Buka tab Pengaturan di kanan bawah aplikasi MetaTrader 5, lalu ketuk blok akun MT5 di bagian paling atas.',
      image: '/assets/aistudio/ios-1-klik-akun-mt5_74b5d098.jpeg',
    },
    {
      step: '02',
      title: 'Pilih akun kompetisi',
      desc: 'Di halaman daftar Akun, pilih akun trading JunoMarkets yang akan didaftarkan ke kompetisi.',
      image: '/assets/aistudio/ios-2-pilih-akun_d7dd5a78.jpeg',
    },
    {
      step: '03',
      title: 'Ketuk Ubah Kata Kunci',
      desc: 'Gulir ke bawah pada halaman detail akun, kemudian pilih menu Ubah Kata Kunci.',
      image: '/assets/aistudio/ios-3-ubah-kata-kunci_892cf3c2.jpeg',
    },
    {
      step: '04',
      title: 'Pilih Investor (hanya baca)',
      desc: 'Pastikan memilih opsi Investor (hanya baca) agar akses hanya digunakan untuk membaca return akun.',
      image: '/assets/aistudio/ios-4-pilih-investor_290e1521.jpeg',
    },
    {
      step: '05',
      title: 'Isi sandi & ketuk ubah',
      desc: 'Masukkan kata sandi utama (tidak mengubah sandi utama), isi sandi investor Baru & Konfirmasi, lalu ketuk ubah.',
      image: '/assets/aistudio/ios-5-isi-sandi_e5d11ef7.jpeg',
    },
  ];

  const androidSteps: GuideStep[] = [
    {
      step: '01',
      title: 'Buka Mengelola akun',
      desc: 'Buka menu samping pada MetaTrader 5 Android, lalu ketuk opsi Mengelola akun.',
      image: '/assets/aistudio/android-1-mengelola-akun_8a08ea4d.jpeg',
    },
    {
      step: '02',
      title: 'Ketuk ikon titik tiga (⋮)',
      desc: 'Pada sudut kanan atas halaman Akun, ketuk ikon titik tiga (⋮).',
      image: '/assets/aistudio/android-2-ubah-kata-kunci_7771aaf6.jpeg',
    },
    {
      step: '03',
      title: 'Pilih Ubah kata kunci',
      desc: 'Dari menu yang muncul di kanan atas, pilih opsi Ubah kata kunci.',
      image: '/assets/aistudio/android-3-pilih-investor_e23c9515.jpeg',
    },
    {
      step: '04',
      title: 'Pilih Ubah kata kunci investor',
      desc: 'Pilih Ubah kata kunci investor, lalu masukkan sandi utama saat ini, buat sandi investor baru & konfirmasi, kemudian ketuk SIAP.',
      image: '/assets/aistudio/android-4-isi-sandi-siap_c313554d.jpeg',
    },
  ];

  const steps = device === 'ios' ? iosSteps : androidSteps;

  return (
    <div className="space-y-6">
      <div className="border border-zinc-800 bg-[#111318] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
          <div className="space-y-1.5">
            <div className="text-xs text-zinc-400">Panduan Peserta · MetaTrader 5</div>
            <h2 className="font-display text-2xl font-bold text-white">
              Cara Membuat Kata Sandi Investor MT5
            </h2>
            <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Pilih jenis perangkat Anda di bawah. Klik gambar untuk memperbesar tampilan langkah. Kata sandi investor bersifat hanya-baca dan aman untuk pembaruan klasemen pukul 20:00 WIB.
            </p>
          </div>

          <div className="inline-flex border border-zinc-700 bg-[#090A0D] p-1 self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setDevice('ios')}
              className={`px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                device === 'ios'
                  ? 'bg-[#D9A436] text-[#090A0D]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>iOS (iPhone)</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('android')}
              className={`px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                device === 'android'
                  ? 'bg-[#D9A436] text-[#090A0D]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Android</span>
            </button>
          </div>
        </div>

        <div className="p-4 border border-zinc-700/80 bg-[#090A0D] text-xs sm:text-sm text-zinc-300 leading-relaxed flex items-start gap-3">
          <CheckCircle2 className="w-4 h-4 text-[#D9A436] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-white">
              {device === 'ios' ? 'Catatan iOS:' : 'Catatan Android:'}
            </span>{' '}
            Memasukkan kata sandi utama saat verifikasi form{' '}
            <span className="text-[#D9A436] font-medium">
              tidak akan mengubah kata sandi utama
            </span>{' '}
            akun trading Anda. Pastikan hanya membagikan kata sandi investor.
          </div>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            device === 'ios' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
          } gap-4`}
        >
          {steps.map((s) => (
            <div
              key={s.step}
              className="border border-zinc-800 bg-[#090A0D] p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="font-mono text-xs text-[#D9A436] tabular-nums">
                  Langkah {s.step}
                </div>
                <h3 className="font-display font-bold text-sm text-white">{s.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{s.desc}</p>
              </div>

              <button
                type="button"
                onClick={() => setZoomedStep(s)}
                className="group relative w-full h-64 bg-black border border-zinc-800 hover:border-[#D9A436]/60 overflow-hidden transition-colors cursor-pointer"
              >
                <img
                  src={s.image}
                  alt={`${device === 'ios' ? 'iOS' : 'Android'} Langkah ${s.step}: ${s.title}`}
                  loading="lazy"
                  className="w-full h-full object-contain"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity px-2.5 py-1.5 bg-[#090A0D]/90 border border-zinc-700 text-[11px] text-white inline-flex items-center gap-1.5">
                    <ZoomIn className="w-3.5 h-3.5 text-[#D9A436]" />
                    <span>Perbesar</span>
                  </span>
                </div>
              </button>
            </div>
          ))}
        </div>

        <div className="border-t border-zinc-800 pt-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div className="space-y-1.5">
            <div className="font-mono text-xs text-zinc-500">Tahap A</div>
            <div className="font-display font-bold text-white">Siapkan Akun Juno</div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Catat ID Akun, nama Server, dan Kata Sandi Investor yang baru dibuat.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-mono text-xs text-zinc-500">Tahap B</div>
            <div className="font-display font-bold text-white">Isi Form Kompetisi</div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Buka menu Competition lalu tekan Daftarkan Akun Trading dengan data lengkap.
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="font-mono text-xs text-zinc-500">Tahap C</div>
            <div className="font-display font-bold text-white">Konfirmasi Aktivasi</div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Konfirmasi ke Admin agar akun berstatus Active. Klasemen diperbarui tiap pukul 20:00 WIB.
            </p>
          </div>
        </div>
      </div>

      {/* Lightbox Zoom Modal */}
      {zoomedStep && (
        <div
          onClick={() => setZoomedStep(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-[#111318] border border-zinc-700 p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs text-[#D9A436]">
                  Langkah {zoomedStep.step} · {device === 'ios' ? 'iOS' : 'Android'}
                </div>
                <h3 className="font-display font-bold text-base text-white">
                  {zoomedStep.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoomedStep(null)}
                aria-label="Tutup pratinjau"
                className="p-1.5 border border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-full max-h-[70vh] bg-black border border-zinc-800 flex items-center justify-center overflow-hidden">
              <img
                src={zoomedStep.image}
                alt={zoomedStep.title}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">{zoomedStep.desc}</p>
          </div>
        </div>
      )}
    </div>
  );
};
