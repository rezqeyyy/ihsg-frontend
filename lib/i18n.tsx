"use client";
// Bahasa Indonesia / English. All UI text lives here; pages call t("key", { var }).
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "id" | "en";
const KEY = "ihsg.lang";

/* The active language is also kept at module level so plain helpers (number/date formatting,
   API error messages) can follow it without receiving it as an argument. */
let current: Lang = "id";
export const getLang = (): Lang => current;

/** Runs in <head> before React hydrates: sets <html lang> from the saved choice. */
export const langInitScript = `(function(){try{var l=localStorage.getItem("${KEY}");if(l==="en"||l==="id"){document.documentElement.lang=l}}catch(e){}})();`;

type Entry = { id: string; en: string };
const D = {
  /* ------------------------------------------------------------ shell */
  "brand.sub": { id: "estimasi sebelum bursa buka pukul 09:00 WIB", en: "estimate before the market opens at 09:00 WIB" },
  "brand.home": { id: "IHSG Opening Estimator, beranda", en: "IHSG Opening Estimator, home" },
  "nav.aria": { id: "Halaman", en: "Pages" },
  "nav.estimate": { id: "Estimasi", en: "Estimate" },
  "nav.simulator": { id: "Simulator", en: "Simulator" },
  "nav.performance": { id: "Performa model", en: "Model performance" },
  "nav.history": { id: "Riwayat", en: "History" },
  "nav.data": { id: "Kualitas data", en: "Data quality" },
  "nav.accuracy": { id: "Akurasi", en: "Accuracy" },
  "nav.business": { id: "Bisnis", en: "Business" },
  "theme.aria": { id: "Tema warna", en: "Color theme" },
  "theme.light": { id: "Mode terang", en: "Light mode" },
  "theme.dark": { id: "Mode gelap", en: "Dark mode" },
  "lang.aria": { id: "Bahasa", en: "Language" },
  "lang.id": { id: "Bahasa Indonesia", en: "Indonesian" },
  "lang.en": { id: "Bahasa Inggris", en: "English" },
  "footer": {
    id: "Estimasi dihasilkan model statistik (Random Forest & XGBoost) untuk keperluan penelitian. Ini informasi, bukan saran investasi. Data: Yahoo Finance.",
    en: "Estimates are produced by a statistical model (Random Forest & XGBoost) for research purposes. This is information, not investment advice. Data: Yahoo Finance.",
  },

  /* ------------------------------------------------------- shared UI */
  "ui.loadError": { id: "Tidak bisa memuat data.", en: "Could not load data." },
  "ui.retry": { id: "Coba lagi", en: "Try again" },
  "ui.empty": {
    id: "Belum ada data. Jalankan notebook Colab sampai bagian 7 lalu salin folder hasilnya ke backend.",
    en: "No data yet. Run the Colab notebook through section 7 and copy its output folder to the backend.",
  },
  "ui.hiddenRows": { id: "{n} baris lain disembunyikan.", en: "{n} more rows hidden." },
  "ctl.source": { id: "Sumber data", en: "Data source" },
  "ctl.historical": { id: "Tanggal historis", en: "Historical date" },
  "ctl.latest": { id: "Data terbaru", en: "Latest data" },
  "ctl.session": { id: "Sesi IHSG", en: "IHSG session" },
  "ctl.dataUntil": { id: "Data tersedia sampai {d}", en: "Data available up to {d}" },
  "ctl.model": { id: "Model", en: "Model" },
  "ctl.main": { id: "(utama)", en: "(main)" },
  "ctl.refetch": { id: "Ambil ulang data", en: "Fetch again" },
  "dir.UP": { id: "Naik", en: "Up" },
  "dir.DOWN": { id: "Turun", en: "Down" },
  "dir.FLAT": { id: "Datar", en: "Flat" },
  "unit.pts": { id: "poin", en: "pts" },
  "range95": { id: "Rentang 95%", en: "95% range" },
  "range95.lower": { id: "rentang 95%", en: "95% range" },

  /* feature & group names (backend sends English labels; these override them) */
  "feat.nikkei_gap": { id: "Gap pembukaan Nikkei 225", en: "Nikkei 225 opening gap" },
  "feat.kospi_gap": { id: "Gap pembukaan KOSPI", en: "KOSPI opening gap" },
  "feat.hangseng_gap": { id: "Gap pembukaan Hang Seng", en: "Hang Seng opening gap" },
  "feat.shanghai_gap": { id: "Gap pembukaan Shanghai", en: "Shanghai opening gap" },
  "feat.eido_ret": { id: "Return semalam EIDO", en: "EIDO overnight return" },
  "feat.idx_ret": { id: "Return semalam IDX ETF", en: "IDX ETF overnight return" },
  "feat.ihsg_lag1": { id: "Return IHSG (T-1)", en: "IHSG return (T-1)" },
  "feat.ihsg_lag2": { id: "Return IHSG (T-2)", en: "IHSG return (T-2)" },
  "feat.ihsg_lag3": { id: "Return IHSG (T-3)", en: "IHSG return (T-3)" },
  "feat.ihsg_rolling_mean_5": { id: "Rata-rata return IHSG 5 hari", en: "IHSG 5-day mean return" },
  "feat.ihsg_rolling_vol_10": { id: "Volatilitas IHSG 10 hari", en: "IHSG 10-day volatility" },
  "group.Asian indices": { id: "Indeks Asia", en: "Asian indices" },
  "group.U.S.-listed Indonesia ETFs": { id: "ETF Indonesia di AS", en: "U.S.-listed Indonesia ETFs" },
  "group.IHSG own history": { id: "Histori IHSG", en: "IHSG history" },
  /* extra variables (notebook Section 2c) */
  "feat.sp500_ret": { id: "Return semalam S&P 500", en: "S&P 500 overnight return" },
  "feat.nasdaq_ret": { id: "Return semalam Nasdaq", en: "Nasdaq overnight return" },
  "feat.vix_ret": { id: "Perubahan VIX (indeks ketakutan AS)", en: "VIX change (U.S. fear index)" },
  "feat.us10y_ret": { id: "Perubahan yield obligasi AS 10 tahun", en: "U.S. 10-year yield change" },
  "feat.usdidr_ret": { id: "Perubahan kurs USD/IDR", en: "USD/IDR exchange-rate change" },
  "feat.dxy_ret": { id: "Perubahan indeks dolar AS (DXY)", en: "U.S. dollar index (DXY) change" },
  "feat.oil_ret": { id: "Perubahan harga minyak WTI", en: "WTI crude oil change" },
  "feat.gold_ret": { id: "Perubahan harga emas", en: "Gold change" },
  "feat.copper_ret": { id: "Perubahan harga tembaga", en: "Copper change" },
  "feat.asx_gap": { id: "Gap pembukaan ASX 200 (Australia)", en: "ASX 200 opening gap (Australia)" },
  "feat.taiex_gap": { id: "Gap pembukaan TAIEX (Taiwan)", en: "TAIEX opening gap (Taiwan)" },
  "feat.sti_gap": { id: "Gap pembukaan STI (Singapura)", en: "STI opening gap (Singapore)" },
  "feat.klci_gap": { id: "Gap pembukaan KLCI (Malaysia)", en: "KLCI opening gap (Malaysia)" },
  "group.U.S. market": { id: "Pasar AS", en: "U.S. market" },
  "group.Currency & commodities": { id: "Kurs & komoditas", en: "Currency & commodities" },
  "group.Other Asian markets": { id: "Bursa Asia lain", en: "Other Asian markets" },

  /* ------------------------------------------------------ morning relay */
  "relay.aria": { id: "Urutan sinyal pra-pasar menuju pembukaan IHSG", en: "Pre-market signals leading to the IHSG open" },
  "relay.title": { id: "Pagi pasar menuju pembukaan IHSG", en: "The market morning before the IHSG opens" },
  "relay.live": { id: "Data terbaru dari Yahoo Finance", en: "Latest data from Yahoo Finance" },
  "relay.replay": { id: "Rekonstruksi dengan data yang tersedia sebelum 09:00 WIB", en: "Reconstructed from data available before 09:00 WIB" },
  "relay.us": { id: "Bursa AS tutup", en: "U.S. market close" },
  "relay.tokyo": { id: "Tokyo & Seoul buka", en: "Tokyo & Seoul open" },
  "relay.hk": { id: "Hong Kong & Shanghai buka", en: "Hong Kong & Shanghai open" },
  "relay.fx": { id: "Kurs & komoditas", en: "Currency & commodities" },
  "relay.sydTokyo": { id: "Sydney, Tokyo & Seoul buka", en: "Sydney, Tokyo & Seoul open" },
  "relay.sea": { id: "Taipei, Singapura & KL buka", en: "Taipei, Singapore & KL open" },
  "relay.daily": { id: "perubahan harian", en: "daily change" },
  "relay.yield": { id: "perubahan yield (pp)", en: "yield change (pp)" },
  "relay.closed": { id: "libur", en: "closed" },
  "relay.overnight": { id: "return semalam", en: "overnight return" },
  "relay.session": { id: "sesi {d}", en: "session {d}" },
  "relay.gap": { id: "gap pembukaan", en: "opening gap" },
  "relay.estimate": { id: "Estimasi pembukaan IHSG", en: "Estimated IHSG open" },
  "relay.from": { id: "dari", en: "from" },

  /* --------------------------------------------------------- estimate */
    "est.inSample": {
    id: "Tanggal ini termasuk data latih model dashboard (sampai {d}), jadi estimasinya in-sample dan tampak lebih akurat dari kenyataan. Untuk akurasi yang jujur, lihat halaman Performa model dan Riwayat (model 2012–2023 yang diuji pada 2024–2025).",
    en: "This date is inside the dashboard model's training data (up to {d}), so the estimate is in-sample and looks more accurate than it really is. For honest accuracy, see the Model performance and History pages (the 2012–2023 model tested on 2024–2025).",
  },
  "est.session": { id: "Sesi {d}", en: "Session {d}" },
  "est.loading": { id: "Memuat sesi…", en: "Loading session…" },
  "est.warnClosed": { id: "{m} libur atau belum buka pada {d}, jadi gap-nya dianggap 0.", en: "{m} was closed or not yet open on {d}, so its gap is set to 0." },
  "est.drivers": { id: "Apa yang menggerakkan estimasi ini", en: "What drives this estimate" },
  "est.driversNote": { id: "Kontribusi tiap sinyal dalam poin persentase (TreeSHAP). Titik awal model {b} pp.", en: "Contribution of each signal in percentage points (TreeSHAP). Model baseline {b} pp." },
  "est.noShap": { id: "Atribusi SHAP tidak tersedia (paket shap belum terpasang di backend).", en: "SHAP attribution is unavailable (the shap package is not installed on the backend)." },
  "est.sentiment": { id: "Sentimen pra-pasar", en: "Pre-market sentiment" },
  "est.sentimentNote": { id: "{n} sinyal pra-pasar distandardisasi dan diberi bobot sesuai pengaruhnya di model, lalu dipetakan ke skala 0–100.", en: "The {n} pre-market signals are standardised, weighted by their influence in the model and mapped to a 0–100 scale." },
  "est.plainTitle": { id: "Dalam bahasa sederhana", en: "In plain words" },
  "est.plain": {
    id: "IHSG kemarin ditutup di {prev}. Dari pergerakan pasar global semalam dan bursa Asia pagi ini, model memperkirakan IHSG dibuka {dir} di sekitar {open} ({chg} poin). Pada 95 dari 100 pagi serupa, pembukaan jatuh di antara {lo} dan {hi}.",
    en: "Yesterday the IHSG closed at {prev}. Based on what global markets did overnight and how Asia opened this morning, the model expects the IHSG to open {dir} at about {open} ({chg} pts). On 95 of 100 similar mornings the opening fell between {lo} and {hi}.",
  },
  "plain.UP": { id: "lebih tinggi", en: "higher" },
  "plain.DOWN": { id: "lebih rendah", en: "lower" },
  "plain.FLAT": { id: "datar", en: "flat" },
  "est.breadth": { id: "{n} dari {m} sinyal mengarah naik.", en: "{n} of {m} signals point up." },
  "sent.Strongly bearish": { id: "Sangat bearish", en: "Strongly bearish" },
  "sent.Bearish": { id: "Bearish", en: "Bearish" },
  "sent.Neutral": { id: "Netral", en: "Neutral" },
  "sent.Bullish": { id: "Bullish", en: "Bullish" },
  "sent.Strongly bullish": { id: "Sangat bullish", en: "Strongly bullish" },
  "est.analogs": { id: "Pagi-pagi serupa di masa lalu", en: "Similar mornings in the past" },
  "est.analogsNote": { id: "{k} sesi dengan sinyal pra-pasar paling mirip. Rata-rata pembukaan IHSG-nya {mean}, dan {share}% dibuka naik.", en: "The {k} past sessions with the most similar pre-market signals. Their average IHSG open was {mean}, and {share}% opened higher." },
  "col.date": { id: "Tanggal", en: "Date" },
  "col.ihsgOpen": { id: "Pembukaan IHSG", en: "IHSG open" },
  "est.inputs": { id: "Semua input model", en: "All model inputs" },
  "est.inputsNote": { id: "Lima input terakhir berasal dari histori IHSG sampai hari sebelumnya. Tidak ada data hari ini yang dipakai selain pembukaan bursa Asia.", en: "The last five inputs come from IHSG history up to the previous day. No same-day data is used except the Asian market openings." },
  "col.signal": { id: "Sinyal", en: "Signal" },
  "col.group": { id: "Kelompok", en: "Group" },
  "col.value": { id: "Nilai", en: "Value" },
  "est.details": { id: "Rincian estimasi", en: "Estimate details" },
  "est.detailsNote": { id: "Rentang 95% dihitung dari sebaran error model pada data 2012–2023.", en: "The 95% range comes from the model's error distribution on 2012–2023 data." },
  "est.prevClose": { id: "Penutupan sebelumnya ({d})", en: "Previous close ({d})" },
  "est.openHat": { id: "Estimasi pembukaan", en: "Estimated open" },
  "est.change": { id: "Perubahan", en: "Change" },
  "est.direction": { id: "Arah", en: "Direction" },
  "est.actual": { id: "Pembukaan sebenarnya: {v}", en: "Actual open: {v}" },
  "est.diff": { id: "Selisih {d} poin.", en: "Difference {d} pts." },
  "est.hit": { id: "Arah tepat", en: "Direction correct" },
  "est.miss": { id: "Arah meleset", en: "Direction missed" },
  "est.inside": { id: "masih di dalam rentang 95%.", en: "inside the 95% range." },
  "est.outside": { id: "di luar rentang 95%.", en: "outside the 95% range." },
  "est.flagged": { id: "Catatan: harga buka di data sama dengan penutupan kemarin (hari ter-flag).", en: "Note: the reported open equals the previous close (flagged day)." },
  "est.fetched": { id: "Data diambil {t}.", en: "Data fetched {t}." },

  /* ----------------------------------------------------------- charts */
  "chart.prevClose": { id: "tutup kemarin", en: "prev. close" },
  "chart.actual": { id: "aktual", en: "actual" },
  "chart.rangeAria": { id: "Rentang 95%: {lo} sampai {hi}, estimasi {est}, penutupan sebelumnya {prev}", en: "95% range: {lo} to {hi}, estimate {est}, previous close {prev}" },
  "chart.gaugeAria": { id: "Skor sentimen {v} dari 100", en: "Sentiment score {v} of 100" },
  "chart.barsAria": { id: "Kontribusi tiap sinyal terhadap estimasi", en: "Contribution of each signal to the estimate" },
  "chart.shareAria": { id: "Porsi kepentingan per kelompok fitur", en: "Importance share per feature group" },

  /* -------------------------------------------------------- simulator */
  "sim.title": { id: "Simulator skenario", en: "Scenario simulator" },
  "sim.intro": {
    id: "Geser sinyal pra-pasar untuk melihat seberapa peka estimasi terhadap tiap sinyal. Histori IHSG tetap. EIDO dan IDX ETF digerakkan bersama karena pergerakannya hampir identik. Ini alat untuk memahami model, bukan ramalan skenario.",
    en: "Move the pre-market signals to see how sensitive the estimate is to each one. IHSG history stays fixed. EIDO and the IDX ETF move together because they track almost identically. This is a tool for understanding the model, not a scenario forecast.",
  },
  "sim.eido": { id: "EIDO & IDX ETF (return semalam)", en: "EIDO & IDX ETF (overnight return)" },
  "sim.nikkei": { id: "Nikkei 225 (gap pembukaan)", en: "Nikkei 225 (opening gap)" },
  "sim.kospi": { id: "KOSPI (gap pembukaan)", en: "KOSPI (opening gap)" },
  "sim.hangseng": { id: "Hang Seng (gap pembukaan)", en: "Hang Seng (opening gap)" },
  "sim.shanghai": { id: "Shanghai (gap pembukaan)", en: "Shanghai (opening gap)" },
  "sim.start": { id: "Titik awal: sesi {d}", en: "Starting point: session {d}" },
  "sim.startNote": { id: "Slider dimulai dari nilai yang benar-benar teramati pagi itu. Estimasi awal {open} ({pct}).", en: "Sliders start at the values actually observed that morning. Initial estimate {open} ({pct})." },
  "sim.reset": { id: "Kembalikan ke nilai asli", en: "Reset to observed values" },
  "sim.observed": { id: "asli {v}", en: "observed {v}" },
  "sim.result": { id: "Estimasi hasil simulasi", en: "Simulated estimate" },
  "sim.vsBase": { id: "Dibanding estimasi awal", en: "Versus initial estimate" },
  "sim.curves": { id: "Kurva sensitivitas", en: "Sensitivity curves" },
  "sim.curvesNote": { id: "Satu sinyal digeser dari −3% sampai +3%, sinyal lain tetap di nilai simulasi. Model pohon datar di luar rentang data latih, jadi skenario ekstrem tidak ikut membesar.", en: "One signal is moved from −3% to +3% while the others stay at their simulated values. Tree models are flat outside the training range, so extreme scenarios do not keep growing." },
  "sim.contrib": { id: "Kontribusi sinyal (simulasi)", en: "Signal contributions (simulated)" },
  "sim.contribNote": { id: "TreeSHAP untuk input hasil simulasi, dalam poin persentase.", en: "TreeSHAP for the simulated inputs, in percentage points." },
  "sim.etfPair": { id: "EIDO & IDX ETF", en: "EIDO & IDX ETF" },

  /* ------------------------------------------------------ performance */
  "perf.title": { id: "Performa model di data uji 2024–2025", en: "Model performance on the 2024–2025 test data" },
  "perf.intro": {
    id: "Model dilatih pada 2012–2023 dan diuji sekali pada 2024–2025. Angka di bawah dibandingkan dengan baseline: zero-return, regresi linear, Ridge, Lasso, ElasticNet, dan tebakan arah mayoritas.",
    en: "Models were trained on 2012–2023 and tested once on 2024–2025. The figures below are compared with baselines: zero-return, linear regression, Ridge, Lasso, ElasticNet and the majority-direction guess.",
  },
  "perf.cfgAria": { id: "Konfigurasi", en: "Configuration" },
  "cfg.A": { id: "A (utama): tanpa hari ter-flag", en: "A (main): flagged days removed" },
  "cfg.B": { id: "B: hari ter-flag = 0", en: "B: flagged days = 0" },
  "cfg.C": { id: "C: tahun bersih saja", en: "C: clean years only" },
  "perf.ensTitle": { id: "Model utama: ensemble Random Forest + XGBoost", en: "Main model: Random Forest + XGBoost ensemble" },
  "perf.ensNote": {
    id: "Prediksi akhir = {rf}% × Random Forest + {xgb}% × XGBoost. Bobot dipilih dari error out-of-fold 2012–2023 (rentang 20–80% supaya kedua model ikut menyumbang), bukan dari data uji. Baris RF dan XGBoost di bawah adalah model tunggalnya sebagai pembanding.",
    en: "Final prediction = {rf}% × Random Forest + {xgb}% × XGBoost. The weight was chosen from 2012–2023 out-of-fold error (limited to 20–80% so both models contribute), not from the test data. The RF and XGBoost rows below are the single models, for comparison.",
  },
  "perf.ensAria": { id: "Komposisi ensemble", en: "Ensemble composition" },
  "perf.metrics": { id: "Metrik error", en: "Error metrics" },
  "perf.metricsNote": {
    id: "Zero-return = menganggap IHSG buka di harga penutupan kemarin. RMSE, MAE dan CV RMSE dalam poin persentase. R² dihitung terhadap zero-return: negatif berarti lebih buruk daripada menganggap pasar buka di harga kemarin. Akurasi arah dihitung pada hari dengan gap ≠ 0.  Akurasi arah seimbang = rata-rata akurasi di hari naik dan hari turun, jadi tidak bisa \"menang\" hanya dengan selalu menebak arah yang paling sering (patokannya 50%).",
    en: "Zero-return = assuming the IHSG opens at the previous close. RMSE, MAE and CV RMSE are in percentage points. R² is measured against zero-return: negative means worse than assuming the market opens at yesterday's close. Directional accuracy is computed on days with a non-zero gap. Balanced directional accuracy = the mean of the hit rates on up days and on down days, so it cannot be gamed by always predicting the more frequent direction (reference 50%).",
  },
  "col.model": { id: "Model", en: "Model" },
  "col.cvRmse": { id: "CV RMSE 2012–23", en: "CV RMSE 2012–23" },
  "col.r2": { id: "R² vs zero", en: "R² vs zero" },
  "col.da": { id: "Akurasi arah", en: "Directional accuracy" },
  "col.daBal": { id: "Akurasi arah seimbang", en: "Balanced directional accuracy" },
  "model.Zero": { id: "Zero-return", en: "Zero-return" },
  "model.LinearRegression": { id: "Linear Regression", en: "Linear Regression" },
  "model.majorityUp": { id: "Selalu tebak naik", en: "Always predict up" },
  "model.majorityDown": { id: "Selalu tebak turun", en: "Always predict down" },
  "model.majority": { id: "Selalu tebak arah terbanyak", en: "Always the most frequent direction" },
  "perf.dm": { id: "Uji Diebold–Mariano", en: "Diebold–Mariano tests" },
  "perf.dmNote": { id: "Apakah selisih akurasi dua model signifikan secara statistik (p < 0,05)? DM negatif berarti model pertama lebih akurat.", en: "Is the accuracy difference between two models statistically significant (p < 0.05)? A negative DM means the first model is more accurate." },
  "col.conclusion": { id: "Kesimpulan", en: "Conclusion" },
  "dm.inconclusive": { id: "tidak signifikan", en: "not significant" },
  "dm.better": { id: "{m} lebih akurat", en: "{m} more accurate" },
  "perf.coverage": { id: "Seberapa sering aktual masuk rentang 95%", en: "How often the actual value falls in the 95% range" },
  "perf.coverageNote": { id: "Idealnya mendekati 95%. Kalau jauh di bawah, rentangnya terlalu sempit untuk periode uji.", en: "Ideally close to 95%. If it is much lower, the range is too narrow for the test period." },
  "col.lower": { id: "Batas bawah", en: "Lower bound" },
  "col.upper": { id: "Batas atas", en: "Upper bound" },
  "col.coverage": { id: "Cakupan", en: "Coverage" },
  "perf.groups": { id: "Kelompok sinyal paling berpengaruh", en: "Most influential signal groups" },
  "perf.groupsNote": { id: "Porsi rata-rata |SHAP| per kelompok pada data uji (konfigurasi A). EIDO dan IDX sangat berkorelasi, jadi dibaca per kelompok.", en: "Share of mean |SHAP| per group on the test data (configuration A). EIDO and IDX are highly correlated, so they are read as a group." },
  "perf.perSignal": { id: "Per sinyal", en: "Per signal" },
  "perf.perSignalNote": { id: "Rata-rata |SHAP| dalam poin persentase.", en: "Mean |SHAP| in percentage points." },
  "perf.series": { id: "Gap pembukaan aktual vs estimasi, 2024–2025", en: "Actual vs estimated opening gap, 2024–2025" },
  "perf.seriesNote": { id: "Arahkan kursor ke grafik untuk melihat nilai per hari.", en: "Hover over the chart to see daily values." },
  "series.actual": { id: "Aktual", en: "Actual" },
  "perf.splits": { id: "Jumlah observasi per partisi", en: "Observations per partition" },
  "perf.hyper": { id: "Hyperparameter terbaik (Optuna)", en: "Best hyperparameters (Optuna)" },

  /* ---------------------------------------------------------- history */
  "hist.title": { id: "Riwayat estimasi", en: "Estimate history" },
  "hist.intro": {
    id: "Setiap hari bursa model membuat estimasi pagi, lalu harga buka sebenarnya diisi otomatis setelah IHSG buka. Dengan begitu error model di dunia nyata bisa dipantau dari hari ke hari.",
    en: "Every trading day the model makes a morning estimate, and the real opening price is filled in automatically once the IHSG opens, so the model's real-world error can be tracked day by day.",
  },
  "hist.logged": { id: "Estimasi yang tercatat", en: "Logged estimates" },
  "hist.empty": { id: "Belum ada. Riwayat terisi otomatis mulai hari bursa berikutnya (dan beberapa hari terakhir diisi saat server menyala).", en: "Nothing yet. The history fills automatically from the next trading day (recent days are added when the server starts)." },
  "col.session": { id: "Sesi", en: "Session" },
  "col.estimate": { id: "Estimasi", en: "Estimate" },
  "col.actual": { id: "Aktual", en: "Actual" },
  "col.diffPts": { id: "Selisih (poin)", en: "Difference (pts)" },
  "col.gapEst": { id: "Gap estimasi", en: "Estimated gap" },
  "col.gapAct": { id: "Gap aktual", en: "Actual gap" },
  "col.direction": { id: "Arah", en: "Direction" },
  "hist.auto": {
    id: "Terisi otomatis setiap hari bursa: estimasi dibuat pukul 08:40 WIB, harga buka sebenarnya diisi setelah 09:00. Kalau ada hari yang terlewat (server tidur), estimasinya dibuat belakangan hanya dari data sebelum hari itu dan diberi label \"otomatis\".",
    en: "Filled automatically every trading day: the estimate is made at 08:40 WIB and the real open is filled in after 09:00. A missed day (server asleep) gets an estimate built afterwards from data before that day only, labelled \"auto\".",
  },
  "hist.notPersistent": {
    id: "Catatan: riwayat masih disimpan di disk server sementara, jadi bisa hilang saat server di-deploy ulang. Isi IHSG_DATABASE_URL di backend supaya permanen.",
    en: "Note: the history is still stored on the server's temporary disk and can be lost on a redeploy. Set IHSG_DATABASE_URL on the backend to keep it permanently.",
  },
  "hist.sumDone": { id: "Hari selesai", en: "Days completed" },
  "hist.sumMae": { id: "Rata-rata selisih", en: "Mean error" },
  "hist.sumDa": { id: "Arah tepat", en: "Direction correct" },
  "hist.sumIn95": { id: "Masuk rentang 95%", en: "Inside 95% range" },
  "hist.sumNote": { id: "{p} menunggu harga buka, {f} hari ter-flag (harga buka basi) tidak dihitung.", en: "{p} awaiting the open, {f} flagged days (stale open) not counted." },
  "col.source": { id: "Sumber", en: "Source" },
  "src.live": { id: "pagi (live)", en: "morning (live)" },
  "src.backfill": { id: "otomatis", en: "auto" },
  "hist.flagged": { id: "ter-flag", en: "flagged" },
  "hist.pending": { id: "menunggu", en: "pending" },
  "hist.hit": { id: "tepat", en: "correct" },
  "hist.miss": { id: "meleset", en: "missed" },
  "hist.backtest": { id: "Uji mundur 2024–2025 ({m})", en: "Backtest 2024–2025 ({m})" },
  "hist.backtestNote": { id: "Rata-rata error absolut dan akurasi arah dalam jendela bergerak 20 hari bursa. Terlihat kapan model sedang bagus dan kapan meleset.", en: "Mean absolute error and directional accuracy over a rolling 20-trading-day window, showing when the model does well and when it misses." },
  "hist.mae": { id: "MAE 20 hari (pp)", en: "20-day MAE (pp)" },
  "hist.da": { id: "Akurasi arah 20 hari", en: "20-day directional accuracy" },

  /* ------------------------------------------------------------- data */
  "data.title": { id: "Kualitas data dan uji kebocoran", en: "Data quality and leakage tests" },
  "data.intro": {
    id: "Data dari Yahoo Finance diperiksa dan dibersihkan sebelum dipakai. Setiap aturan hanya melihat data hari itu atau sebelumnya, dan harga yang hilang tidak pernah diisi dengan nilai masa depan.",
    en: "Data from Yahoo Finance is checked and cleaned before use. Every rule looks only at that day or earlier, and missing prices are never filled with future values.",
  },
  "data.leak": { id: "Uji kebocoran data", en: "Data leakage tests" },
  "data.leakNote": { id: "Diuji otomatis di notebook. Uji perturbasi mengacak semua data yang belum diketahui pukul 08:35 WIB dan memastikan input model tidak berubah.", en: "Run automatically in the notebook. The perturbation test scrambles all data not yet known at 08:35 WIB and checks that the model inputs do not change." },
  "data.pass": { id: "lolos", en: "passed" },
  "data.fail": { id: "gagal", en: "failed" },
  "data.leakMissing": { id: "File leakage_tests.csv belum ada. Jalankan bagian 2b di notebook.", en: "leakage_tests.csv is missing. Run section 2b of the notebook." },
  "data.removed": { id: "Baris yang dibuang saat pembersihan", en: "Rows removed during cleaning" },
  "data.missing": { id: "Missing value setelah penyelarasan kalender", en: "Missing values after calendar alignment" },
  "data.missingNote": { id: "Bursa Asia libur dan ETF tanpa sesi baru dianggap 0. Baris awal (warm-up) dibuang.", en: "Asian market holidays and ETFs without a new session are set to 0. Warm-up rows at the start are dropped." },
  "col.column": { id: "Kolom", en: "Column" },
  "col.missing": { id: "Kosong", en: "Missing" },
  "col.setZero": { id: "Diisi 0", en: "Set to 0" },
  "col.rule": { id: "Aturan", en: "Rule" },
  "rule.removed_duplicates": { id: "Tanggal duplikat", en: "Duplicate dates" },
  "rule.removed_weekend": { id: "Baris akhir pekan", en: "Weekend rows" },
  "rule.removed_missing_open_close": { id: "Open/Close kosong", en: "Missing Open/Close" },
  "rule.removed_nonpositive": { id: "Harga ≤ 0", en: "Price ≤ 0" },
  "rule.removed_flat_zero_volume": { id: "Baris libur palsu Yahoo", en: "Yahoo placeholder holiday rows" },
  "rule.removed_price_jump": { id: "Lonjakan > 20%", en: "Jump > 20%" },
  "rule.kept": { id: "Baris tersisa", en: "Rows kept" },
  "data.flagShare": { id: "Porsi hari dengan Open = Close kemarin (%)", en: "Share of days with Open = previous Close (%)" },
  "data.flagShareNote": { id: "Tabel 3.2. Pada IHSG tahun 2020, 2022 dan 2023 porsinya terlalu besar untuk gap asli, sehingga hari-hari ini ditangani khusus (konfigurasi A, B, C). Periode uji 2024–2025 bersih.", en: "Table 3.2. For the IHSG in 2020, 2022 and 2023 the share is too high to be genuine gaps, so these days are handled separately (configurations A, B, C). The 2024–2025 test period is clean." },
  "data.raw": { id: "Data mentah sebelum dibersihkan", en: "Raw data before cleaning" },
  "data.other": { id: "Pemeriksaan lain (hanya dilaporkan)", en: "Other checks (reported only)" },
  "data.verify": { id: "Verifikasi manual harga pembukaan", en: "Manual verification of opening prices" },
  "data.verifyDone": { id: "Hasil perbandingan 100 hari sampel dengan data resmi IDX.", en: "Comparison of 100 sampled days with official IDX data." },
  "data.verifyTodo": { id: "100 hari sampel menunggu diisi dengan data resmi IDX di verification_sample.csv, lalu jalankan sel skor di notebook.", en: "100 sampled days are waiting to be filled with official IDX data in verification_sample.csv; then run the scoring cell in the notebook." },

  /* --------------------------------------------------------- accuracy */
  "acc.title": { id: "Seberapa akurat estimasinya?", en: "How accurate is the estimate?" },
  "acc.intro": {
    id: "Semua angka berasal dari data uji 2024–2025 yang tidak pernah dilihat model saat dilatih. Karena ini estimator, akurasi dibaca dari empat sisi: arah, rentang, besar meleset, dan kekuatan sinyal.",
    en: "All figures come from the 2024–2025 test data, which the model never saw during training. Because this is an estimator, accuracy is read from four angles: direction, range, size of the miss, and signal strength.",
  },
  "acc.kpiDir": { id: "Arah benar", en: "Direction correct" },
  "acc.kpiDirSub": { id: "hari tebakan NAIK/TURUN benar (tebak acak = 50%)", en: "days the UP/DOWN call was right (coin flip = 50%)" },
  "acc.kpiRange": { id: "Masuk rentang", en: "Inside the range" },
  "acc.kpiRangeSub": { id: "hari pembukaan aktual ada di dalam rentang 95%", en: "days the actual open fell inside the 95% range" },
  "acc.kpiErr": { id: "Rata-rata meleset", en: "Average miss" },
  "acc.kpiErrSub": { id: "poin IHSG, pembukaan aktual vs estimasi", en: "IHSG points, actual vs estimated open" },
  "acc.kpi20": { id: "Meleset ≤ 20 poin", en: "Miss ≤ 20 points" },
  "acc.kpi20Sub": { id: "hari selisihnya paling banyak 20 poin", en: "days the miss was at most 20 points" },
  "acc.plain": {
    id: "IHSG bergerak sedikit antara penutupan kemarin dan pembukaan pagi ini (gap pembukaan). Tebak acak NAIK/TURUN benar 50% dari waktu. Model utama benar pada {da} hari, dan estimasinya rata-rata meleset {err} poin dari pembukaan sebenarnya. Harga saham penuh noise sehingga tidak ada model yang bisa 100%; nilainya ada pada lebih sering benar daripada kebetulan dan pada tahu seberapa yakin model itu.",
    en: "The IHSG moves a little between yesterday's close and this morning's open (the opening gap). Guessing UP or DOWN at random is right 50% of the time. The main model is right on {da} of days, and its estimate misses the real opening by {err} points on average. Stock prices are noisy, so no model reaches 100%; the value lies in being right more often than chance and in knowing how sure the model is.",
  },
  "acc.byModel": { id: "Arah benar per model", en: "Direction correct per model" },
  "acc.byModelNote": { id: "Garis putus-putus = tebak acak 50%. Batang gelap = model utama.", en: "Dashed line = coin flip 50%. Dark bar = main model." },
  "acc.coin": { id: "tebak acak 50%", en: "coin flip 50%" },
  "acc.table": { id: "Rincian per model", en: "Details per model" },
  "col.dirAcc": { id: "Arah benar", en: "Direction correct" },
  "col.dirBal": { id: "Arah (seimbang)", en: "Direction (balanced)" },
  "col.inRange": { id: "Masuk rentang 95%", en: "Inside 95% range" },
  "col.errPts": { id: "Rata-rata meleset (poin)", en: "Average miss (pts)" },
  "col.w20": { id: "Meleset ≤ 20 poin", en: "Miss ≤ 20 pts" },
  "col.cvDir": { id: "Arah benar (validasi)", en: "Direction (validation)" },
  "acc.strong": { id: "Sinyal kuat lebih sering benar", en: "Strong signals are right more often" },
  "acc.strongNote": {
    id: "Saat ragu, model memberi estimasi yang kecil. Kalau hanya sinyal kuat yang dipakai, akurasi naik tetapi jumlah hari yang punya sinyal berkurang. Ambang ditetapkan dari data 2012–2023, bukan dari data uji.",
    en: "When unsure, the model gives a small estimate. Using only strong signals raises accuracy but leaves fewer days with a signal. Thresholds are fixed on 2012–2023 data, not on the test data.",
  },
  "strength.all": { id: "Semua hari", en: "All days" },
  "strength.q": { id: "Sinyal > persentil {q}", en: "Signal > {q}th percentile" },
  "acc.daysShare": { id: "{p} hari", en: "{p} of days" },
  "acc.ablation": { id: "Pengaruh variabel & data tambahan", en: "Effect of extra variables & more data" },
  "acc.ablationNote": {
    id: "Saran dosen: lebih banyak data dan variabel. Setiap kandidat diuji pada hari validasi 2012–2023 yang sama dengan hyperparameter yang sama, dan pilihannya hanya berdasarkan validasi. Kolom uji 2024–2025 sebagai informasi. Baris tebal = yang dipakai model ({n} variabel, data mulai {y}).",
    en: "Supervisor's advice: more data and more variables. Every candidate is tested on the same 2012–2023 validation days with the same hyperparameters, and the choice is based on validation only. The 2024–2025 test columns are for information. Bold row = the one the model uses ({n} variables, data from {y}).",
  },
  "acc.ablationUp": { id: "Arah benar pada data uji: {a} (variabel proposal) → {b} (model sekarang).", en: "Direction correct on the test data: {a} (proposal variables) → {b} (current model)." },
  "col.candidate": { id: "Kandidat", en: "Candidate" },
  "col.nFeat": { id: "Variabel", en: "Variables" },
  "col.cvDa": { id: "Arah benar (validasi)", en: "Direction (validation)" },
  "col.testDa": { id: "Arah benar (uji)", en: "Direction (test)" },
  "set.base": { id: "Variabel proposal", en: "Proposal variables" },
  "set.base+us": { id: "+ pasar AS", en: "+ U.S. market" },
  "set.base+fxcom": { id: "+ kurs & komoditas", en: "+ currency & commodities" },
  "set.base+asia2": { id: "+ bursa Asia lain", en: "+ other Asian markets" },
  "set.base+us+fxcom": { id: "+ pasar AS, kurs & komoditas", en: "+ U.S. market, currency & commodities" },
  "set.all": { id: "Semua variabel", en: "All variables" },
  "set.from": { id: "data mulai {y}", en: "data from {y}" },
  "acc.cls": { id: "Pembanding: klasifikasi NAIK/TURUN", en: "Comparison: UP/DOWN classification" },
  "acc.clsNote": {
    id: "Random Forest dan XGBoost classifier dilatih langsung untuk menebak arah, lalu dibandingkan dengan arah dari model regresi pada hari yang sama. \"Yakin\" = probabilitas ≥ 60% atau ≤ 40%.",
    en: "Random Forest and XGBoost classifiers are trained directly to call the direction and compared with the direction of the regression model on the same days. \"Confident\" = probability ≥ 60% or ≤ 40%.",
  },
  "col.testAcc": { id: "Akurasi uji", en: "Test accuracy" },
  "col.testBal": { id: "Akurasi seimbang", en: "Balanced accuracy" },
  "col.confAcc": { id: "Akurasi saat yakin", en: "Accuracy when confident" },
  "col.confShare": { id: "Porsi hari yakin", en: "Share of confident days" },
  "acc.bt": { id: "Berapa nilai sinyal ini? (simulasi teoretis)", en: "What is the signal worth? (theoretical simulation)" },
  "acc.btNote": { id: "Hasil kumulatif 2024–2025 kalau posisi mengikuti arah estimasi, dibanding selalu beli.", en: "Cumulative 2024–2025 result when the position follows the estimated direction, versus always buying." },
  "acc.btWarn": {
    id: "Teoretis: simulasi menganggap posisi diambil di harga penutupan kemarin, jadi ini mengukur besarnya informasi dalam estimasi, bukan keuntungan yang pasti didapat dengan membeli saat pasar buka.",
    en: "Theoretical: the simulation assumes a position at yesterday's close, so it measures how much information the estimate carries, not a profit you are sure to make by buying at the open.",
  },
  "col.strategy": { id: "Strategi", en: "Strategy" },
  "col.cost": { id: "Biaya (bps)", en: "Cost (bps)" },
  "col.totalRet": { id: "Hasil total", en: "Total return" },
  "col.winRate": { id: "Transaksi untung", en: "Winning trades" },
  "col.maxDd": { id: "Penurunan terdalam", en: "Max drawdown" },
  "col.trades": { id: "Transaksi", en: "Trades" },
  "strat.all": { id: "Ikuti semua sinyal", en: "Follow every signal" },
  "strat.strong": { id: "Hanya sinyal kuat", en: "Strong signals only" },
  "strat.long": { id: "Selalu beli (tanpa model)", en: "Always buy (no model)" },
  "strat.perfect": { id: "Tahu masa depan (batas atas)", en: "Perfect foresight (upper limit)" },
  "acc.empty": {
    id: "Data akurasi belum ada. Jalankan notebook versi terbaru (bagian 2c dan 5b–5e), lalu salin folder hasilnya ke backend.",
    en: "No accuracy data yet. Run the latest notebook (sections 2c and 5b–5e) and copy its output folder to the backend.",
  },

  /* --------------------------------------------------------- business */
  "biz.title": { id: "Model bisnis", en: "Business model" },
  "biz.intro": {
    id: "Siapa yang memakai, apa yang mereka dapat, dan bagaimana layanan ini menghasilkan uang. Harga adalah usulan yang masih perlu divalidasi dengan riset pasar.",
    en: "Who uses it, what they get, and how the service makes money. Prices are proposals that still need validation through market research.",
  },
  "biz.product": { id: "Produknya", en: "The product" },
  "biz.productText": {
    id: "Setiap hari bursa pukul 08:35 WIB, sebelum IHSG buka pukul 09:00, pelanggan melihat perkiraan harga pembukaan, arahnya, rentang keyakinan, dan alasan di baliknya. Semuanya lewat web, tanpa instalasi.",
    en: "Every trading day at 08:35 WIB, before the IHSG opens at 09:00, subscribers see the expected opening price, its direction, a confidence range and the reasons behind it. All on the web, nothing to install.",
  },
  "biz.users": { id: "Siapa penggunanya", en: "Who uses it" },
  "biz.u1": { id: "Perusahaan sekuritas & remisier: menyiapkan rekomendasi pagi dan order pra-pembukaan (08:45–08:58) untuk nasabah.", en: "Securities firms & remisiers: prepare morning calls and pre-opening orders (08:45–08:58) for clients." },
  "biz.u2": { id: "Manajer investasi & hedge fund: merencanakan transaksi awal hari dan mengelola risiko posisi semalam.", en: "Fund managers & hedge funds: plan the first trades of the day and manage overnight risk." },
  "biz.u3": { id: "Investor ritel aktif: gambaran arah pasar sebelum bursa buka.", en: "Active retail investors: a view of market direction before the open." },
  "biz.pricing": { id: "Paket langganan", en: "Subscription plans" },
  "biz.free": { id: "Gratis", en: "Free" },
  "biz.freeWho": { id: "semua orang (pemasaran)", en: "anyone (marketing)" },
  "biz.freeInc": { id: "estimasi tertunda (setelah 09:00 WIB) dan halaman akurasi", en: "delayed estimate (after 09:00 WIB) and the accuracy page" },
  "biz.ind": { id: "Individu", en: "Individual" },
  "biz.indWho": { id: "investor ritel, remisier independen", en: "retail investors, independent remisiers" },
  "biz.indInc": { id: "estimasi 08:35 WIB, rentang, penggerak, simulator, notifikasi", en: "08:35 WIB estimate, range, drivers, simulator, alerts" },
  "biz.corp": { id: "Korporat", en: "Corporate" },
  "biz.corpWho": { id: "perusahaan sekuritas, manajer investasi", en: "securities firms, fund managers" },
  "biz.corpInc": { id: "semua fitur Individu, akun tim, akses API, ekspor histori", en: "all Individual features, team accounts, API access, history export" },
  "biz.month": { id: "/bulan", en: "/month" },
  "biz.perUserMonth": { id: "+ RM {v} per pengguna/bulan", en: "+ RM {v} per user/month" },
  "biz.calc": { id: "Kalkulator harga korporat", en: "Corporate price calculator" },
  "biz.calcNote": { id: "Perusahaan membayar biaya dasar plus biaya per pengguna, sehingga lebih murah per orang daripada paket individu.", en: "A company pays a base fee plus a per-user fee, so it costs less per person than individual plans." },
  "biz.nUsers": { id: "Jumlah pengguna (remisier/analis)", en: "Number of users (remisiers/analysts)" },
  "biz.baseFee": { id: "Biaya dasar (RM/bulan)", en: "Base fee (RM/month)" },
  "biz.userFee": { id: "Per pengguna (RM/bulan)", en: "Per user (RM/month)" },
  "biz.monthly": { id: "per bulan untuk perusahaan", en: "per month for the company" },
  "biz.perUser": { id: "per pengguna per bulan", en: "per user per month" },
  "biz.vsInd": { id: "dibanding RM {v} paket individu", en: "versus RM {v} individual plan" },
  "biz.saving": { id: "lebih hemat dari paket individu", en: "cheaper than individual plans" },
  "biz.proj": { id: "Proyeksi 3 tahun (asumsi)", en: "3-year projection (assumptions)" },
  "biz.projNote": { id: "Angka perencanaan dari notebook (bagian 8c), bukan hasil. Biaya terbesar adalah lisensi data pasar resmi.", en: "Planning figures from the notebook (section 8c), not results. The largest cost is the official market-data licence." },
  "biz.breakEven": { id: "Titik impas: sekitar {n} pelanggan individu, atau {c} perusahaan dengan 50 pengguna.", en: "Break-even: about {n} individual subscribers, or {c} companies with 50 users." },
  "biz.license": {
    id: "Penggunaan komersial membutuhkan lisensi data pasar resmi. Data Yahoo Finance hanya untuk penggunaan pribadi dan penelitian.",
    en: "Commercial use requires an official market-data licence. Yahoo Finance data is for personal and research use only.",
  },
  "biz.empty": { id: "Proyeksi belum ada. Jalankan bagian 8c di notebook terbaru.", en: "No projection yet. Run section 8c of the latest notebook." },
  "col.year": { id: "Tahun", en: "Year" },
  "col.individual": { id: "Pelanggan individu", en: "Individual subscribers" },
  "col.companies": { id: "Perusahaan", en: "Companies" },
  "col.usersPer": { id: "Pengguna/perusahaan", en: "Users/company" },
  "col.revenue": { id: "Pendapatan (RM)", en: "Revenue (RM)" },
  "col.costRm": { id: "Biaya (RM)", en: "Cost (RM)" },
  "col.profit": { id: "Laba (RM)", en: "Profit (RM)" },
  "series.revenue": { id: "Pendapatan", en: "Revenue" },
  "series.cost": { id: "Biaya", en: "Cost" },

  /* ---------------------------------------------------- system tests */
  "data.sys": { id: "Pengujian sistem (black-box)", en: "System (black-box) tests" },
  "data.sysNote": { id: "Skenario dari sisi pengguna (input normal, hari libur, file hilang, format berbeda) diuji otomatis di notebook, bagian 8b.", en: "User-side scenarios (normal input, holidays, missing files, different formats) tested automatically in the notebook, section 8b." },
  "data.sysPass": { id: "{n} dari {m} uji lolos", en: "{n} of {m} tests passed" },
  "data.sysMissing": { id: "system_tests.csv belum ada. Jalankan bagian 8b di notebook terbaru.", en: "system_tests.csv is missing. Run section 8b of the latest notebook." },
  "col.scenario": { id: "Skenario", en: "Scenario" },
  "col.input": { id: "Input", en: "Input" },
  "col.expected": { id: "Hasil yang diharapkan", en: "Expected" },
  "col.result": { id: "Hasil sebenarnya", en: "Actual result" },
  "col.status": { id: "Status", en: "Status" },
  "data.extra": { id: "Variabel tambahan", en: "Additional variables" },
  "data.extraNote": { id: "Status data S&P 500, VIX, kurs, komoditas dan bursa Asia lain yang diunduh notebook lewat yfinance.", en: "Status of the S&P 500, VIX, currency, commodity and other Asian-market data downloaded by the notebook via yfinance." },
  "col.instrument": { id: "Instrumen", en: "Instrument" },
  "col.ticker": { id: "Ticker", en: "Ticker" },
  "col.file": { id: "File", en: "File" },

    /* -------------------------------------------------------------- api */
    "api.local": { id: "Backend tidak bisa dihubungi di {url}. Jalankan dulu: uvicorn app.main:app --port 8000", en: "Cannot reach the backend at {url}. Start it first: uvicorn app.main:app --port 8000" },
    "api.remote": {
        id: "Backend di {url} tidak bisa dihubungi dari {here}. Kemungkinan: (1) server sedang bangun dari mode tidur, tunggu ±1 menit lalu klik \"Coba lagi\"; (2) CORS: tambahkan {here} ke environment variable IHSG_CORS_ORIGINS di backend (atau isi dengan *), lalu redeploy.",
        en: "The backend at {url} cannot be reached from {here}. Possible causes: (1) the server is waking up from sleep, wait about a minute and click \"Try again\"; (2) CORS: add {here} to the IHSG_CORS_ORIGINS environment variable on the backend (or set it to *), then redeploy.",
    },"api.crash": {
        id: "Backend di {url} berhenti saat memproses permintaan ini (halaman lain bisa terhubung, jadi bukan masalah CORS). Penyebab paling umum di Render gratis: kehabisan memori 512 MB saat memuat model. Cek tab Logs di Render, lalu klik \"Coba lagi\".",
        en: "The backend at {url} stopped while handling this request (other pages connect fine, so this is not CORS). The most common cause on Render's free plan is running out of its 512 MB memory while loading the model. Check the Logs tab on Render, then click \"Try again\".",
    },
} satisfies Record<string, Entry>;

export type TKey = keyof typeof D;

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const e = (D as Record<string, Entry>)[key];
  let s = e ? e[lang] : key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Translate with the module-level language (for non-React helpers). */
export const tr = (key: string, vars?: Record<string, string | number>) => translate(current, key, vars);

/* Texts that arrive from the notebook reports in English: translated by pattern for Indonesian. */
const REPORT_ID: [RegExp, string][] = [
  [/every ETF return comes from a U\.S\. session dated before T/, "setiap return ETF berasal dari sesi AS bertanggal sebelum T"],
  [/every ETF \/ U\.S\. \/ FX \/ commodity value comes from a session dated before T \((\d+) series\)/, "setiap nilai ETF, pasar AS, kurs dan komoditas berasal dari sesi bertanggal sebelum T ($1 seri)"],
  [/perturbation test: features of T unchanged when all future data is scrambled \((\d+) dates\)/, "uji perturbasi: fitur hari T tidak berubah saat semua data masa depan diacak ($1 tanggal)"],
  [/\(sanity\) the scrambling really changed the target y_T/, "(kontrol) pengacakan benar-benar mengubah target y_T"],
  [/live builder \(data from T onward removed\) == training row \((\d+) dates\)/, "pembangun fitur live (data mulai T dihapus) sama dengan baris training ($1 tanggal)"],
  [/config (\w): train < val < test, no overlapping \/ duplicated dates/, "konfigurasi $1: train < val < test, tanpa tanggal tumpang tindih atau duplikat"],
  [/target column is not among the features/, "kolom target tidak termasuk fitur"],
  [/no feature is suspiciously correlated with the target \(max \|r\| = ([\d.]+) < 0\.9\)/, "tidak ada fitur yang berkorelasi mencurigakan dengan target (maks |r| = $1 < 0,9)"],
  [/market closed on T -> 0/, "bursa libur pada T → 0"],
  [/no new U\.S\. session -> 0/, "tidak ada sesi AS baru → 0"],
  [/no new session \(U\.S\. \/ FX \/ commodity\) -> 0/, "tidak ada sesi baru (AS / kurs / komoditas) → 0"],
  [/warm-up rows dropped/, "baris warm-up dibuang"],
  [/^row dropped$/, "baris dibuang"],
];
export function translateReport(text: string, lang: Lang): string {
  if (lang === "en") return text.replace(/->/g, "→");
  return REPORT_ID.reduce((s, [re, rep]) => s.replace(re, rep), text);
}

/* ---------------------------------------------------------------- React */
interface I18n { lang: Lang; setLang: (l: Lang) => void; t: (key: TKey, vars?: Record<string, string | number>) => string }
const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangS] = useState<Lang>("id");
  current = lang;  // keep helpers in sync during this render

  useEffect(() => {
    try {
      const l = localStorage.getItem(KEY);
      if (l === "en" || l === "id") setLangS(l);
    } catch { /* private mode */ }
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((l: Lang) => {
    current = l;
    setLangS(l);
    try { localStorage.setItem(KEY, l); } catch { /* private mode */ }
  }, []);
  const t = useCallback((key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n must be used inside I18nProvider");
  return v;
}