/* =====================================================
   FITPLANNER — script.js (Frontend Only / LocalStorage)
   Semua logika SPA, autentikasi, absensi, latihan, profil
   ===================================================== */

// =====================================================
// SISTEM NOTIFIKASI CUSTOM (PENGGANTI ALERT BAWAAN)
// =====================================================
function showCustomModal(options) {
    return new Promise(resolve => {
        let overlay = document.getElementById('custom-modal-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'custom-modal-overlay';
            overlay.className = 'custom-modal-overlay';
            overlay.innerHTML = `
                <div class="custom-modal-box">
                    <div class="custom-modal-icon" id="custom-modal-icon"></div>
                    <div class="custom-modal-title" id="custom-modal-title"></div>
                    <div class="custom-modal-text" id="custom-modal-text"></div>
                    <input type="text" class="custom-modal-input" id="custom-modal-input">
                    <div class="custom-modal-actions">
                        <button class="custom-modal-btn custom-btn-cancel" id="custom-btn-cancel">Batal</button>
                        <button class="custom-modal-btn custom-btn-confirm" id="custom-btn-confirm">OK</button>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);
        }

        const iconEl = document.getElementById('custom-modal-icon');
        const titleEl = document.getElementById('custom-modal-title');
        const textEl = document.getElementById('custom-modal-text');
        const inputEl = document.getElementById('custom-modal-input');
        const btnCancel = document.getElementById('custom-btn-cancel');
        const btnConfirm = document.getElementById('custom-btn-confirm');

        const { type, title, text, showCancel, inputType } = options;

        iconEl.innerHTML = type === 'error' ? '❌' : type === 'success' ? '✅' : type === 'warning' ? '⚠️' : '🔔';
        titleEl.textContent = title || 'Informasi';
        textEl.textContent = text || '';
        
        if (inputType) {
            inputEl.style.display = 'block';
            inputEl.type = inputType;
            inputEl.value = '';
            setTimeout(() => inputEl.focus(), 300);
        } else {
            inputEl.style.display = 'none';
        }

        btnCancel.style.display = showCancel ? 'block' : 'none';

        // Bersihkan event listener lama agar eksekusi tidak tertumpuk
        const newBtnConfirm = btnConfirm.cloneNode(true);
        const newBtnCancel = btnCancel.cloneNode(true);
        btnConfirm.parentNode.replaceChild(newBtnConfirm, btnConfirm);
        btnCancel.parentNode.replaceChild(newBtnCancel, btnCancel);

        newBtnConfirm.onclick = () => {
            closeModal();
            resolve(inputType ? inputEl.value : true);
        };
        
        newBtnCancel.onclick = () => {
            closeModal();
            resolve(inputType ? null : false);
        };

        function closeModal() {
            overlay.classList.remove('active');
        }

        setTimeout(() => overlay.classList.add('active'), 10);
    });
}

const appAlert = (title, text, type = 'info') => showCustomModal({ title, text, type });
const appConfirm = (title, text) => showCustomModal({ title, text, type: 'warning', showCancel: true });
const appPrompt = (title, text, inputType = 'text') => showCustomModal({ title, text, type: 'info', showCancel: true, inputType });


// =====================================================
// NAVIGASI (SPA)
// =====================================================
function navigateTo(sectionId) {
    document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));

    const target = document.getElementById(sectionId);
    if (target) {
        target.classList.add('active');
        window.scrollTo(0, 0);
    }

    // TAMBAHAN: Simpan halaman terakhir ke memori
    localStorage.setItem('currentSection', sectionId); 

    const nav = document.getElementById('app-nav');
    const hideNav = ['section-signin', 'section-login', 'section-home'];
    nav.style.display = hideNav.includes(sectionId) ? 'none' : 'flex';

    // === Tampilkan Data di Dashboard ===
    if (sectionId === 'section-dashboard') {
        const activeUser = JSON.parse(localStorage.getItem('currentUser')) || {};
        const savedName = activeUser.name || 'Pengguna';
        const dashName  = document.getElementById('dashboard-username');
        if (dashName) dashName.textContent = savedName;
    }

    // === Tampilkan Data di Profil ===
    if (sectionId === 'section-profile') {
        const activeUser = JSON.parse(localStorage.getItem('currentUser')) || {};
        const savedName = activeUser.name || 'Nama Pengguna';
        const savedNim = activeUser.nim || 'NIM / NIDN';
        const savedGender = activeUser.gender || 'Laki-laki';
        
        // PERUBAHAN: Tarik data dari profil user spesifik, bukan data global
        const savedWeight = activeUser.weight || '';
        const savedHeight = activeUser.height || '';
        const savedPhoto = activeUser.photo || null;
        
        // Menghubungkan variabel dengan elemen di HTML
        const profileName = document.getElementById('user-name');
        const profileNim = document.getElementById('user-nim');
        const profileGender = document.getElementById('input-gender');
        const profileWeight = document.getElementById('input-weight');
        const profileHeight = document.getElementById('input-height');
        const profileImg = document.getElementById('profile-img');
        
        // Menerapkan data dari memori ke tampilan layar
        if (profileName) profileName.textContent = savedName;
        if (profileNim) profileNim.textContent = savedNim;
        if (profileGender) profileGender.value = savedGender;
        if (profileWeight) profileWeight.value = savedWeight;
        if (profileHeight) profileHeight.value = savedHeight;
        
        if (profileImg) {
            if (savedPhoto) {
                profileImg.src = savedPhoto;
            } else {
                // Menampilkan inisial nama secara otomatis jika belum ada foto
                profileImg.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(savedName)}&background=04173B&color=fff&size=128`;
            }
        }
    }

    if (sectionId === 'section-latihan-main') {
        initMuscleHover();
    }
}

// =====================================================
// LANDING PAGE — TOMBOL PUBLIK
// =====================================================
function scrollToGetStarted() {
    document.getElementById('home-get-started').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function scrollToFooter() {
    document.getElementById('home-footer').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function goToLoginFromHome() {
    await appAlert('Akses Terkunci', 'Silakan Login atau Daftar terlebih dahulu untuk mengakses halaman ini.', 'warning');
    navigateTo('section-login');
}

// =====================================================
// AUTENTIKASI (LOGIN & REGISTER via LocalStorage dengan Multi-Akun)
// =====================================================

async function handleRegister() {
    const name = document.getElementById('reg-name').value.trim();
    const nim = document.getElementById('reg-nim').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const gender = document.getElementById('reg-gender').value;
    const terms = document.getElementById('reg-terms').checked;

    if (!name || !nim || !email || !password || !gender) {
        await appAlert('Perhatian', 'Harap isi semua kolom pendaftaran!', 'warning'); return;
    }
    if (password.length < 6) {
        await appAlert('Perhatian', 'Password minimal 6 karakter!', 'warning'); return;
    }
    if (!terms) {
        await appAlert('Perhatian', 'Anda harus menyetujui Syarat & Ketentuan!', 'warning'); return;
    }

    // Mengambil database user dari memori atau buat baru jika kosong
    let users = JSON.parse(localStorage.getItem('app_users')) || [];

    // Validasi agar NIM atau Email tidak ganda
    const isExist = users.find(u => u.nim === nim || u.email === email);
    if (isExist) {
        await appAlert('Pendaftaran Gagal', 'NIM atau Email ini sudah pernah terdaftar!', 'error'); return;
    }

    // Masukkan akun baru ke dalam database memori
    users.push({ name, nim, email, password, gender });
    localStorage.setItem('app_users', JSON.stringify(users));

    await appAlert('Pendaftaran Sukses', 'Akun berhasil dibuat! Silakan masuk dengan akun Anda.', 'success');
    
    // Bersihkan formulir
    document.getElementById('reg-name').value = '';
    document.getElementById('reg-nim').value = '';
    document.getElementById('reg-email').value = '';
    document.getElementById('reg-password').value = '';
    document.getElementById('reg-gender').value = '';
    document.getElementById('reg-terms').checked = false;

    navigateTo('section-login');
}

function handleRegisterFromHome() {
    const name = document.getElementById('home-reg-name').value.trim();
    const nim = document.getElementById('home-reg-nim').value.trim();
    const email = document.getElementById('home-reg-email').value.trim();
    const password = document.getElementById('home-reg-password').value;
    const gender = document.getElementById('home-reg-gender').value;
    const terms = document.getElementById('home-reg-terms').checked;
    const errorEl = document.getElementById('home-reg-error');
    const successEl = document.getElementById('home-reg-success');

    errorEl.style.display = 'none';
    successEl.style.display = 'none';

    if (!name || !nim || !email || !password || !gender) {
        errorEl.textContent = 'Harap isi semua kolom!';
        errorEl.style.display = 'block'; return;
    }
    if (password.length < 6) {
        errorEl.textContent = 'Password minimal 6 karakter!';
        errorEl.style.display = 'block'; return;
    }
    if (!terms) {
        errorEl.textContent = 'Anda harus menyetujui Syarat & Ketentuan!';
        errorEl.style.display = 'block'; return;
    }

    let users = JSON.parse(localStorage.getItem('app_users')) || [];
    
    const isExist = users.find(u => u.nim === nim || u.email === email);
    if (isExist) {
        errorEl.textContent = 'NIM atau Email ini sudah terdaftar!';
        errorEl.style.display = 'block'; return;
    }

    users.push({ name, nim, email, password, gender });
    localStorage.setItem('app_users', JSON.stringify(users));

    successEl.textContent = 'Pendaftaran berhasil! Mengalihkan ke halaman Login...';
    successEl.style.display = 'block';

    setTimeout(() => { navigateTo('section-login'); }, 1500);
}

function handleLogin() {
    const loginId = document.getElementById('login-id').value.trim();
    const password = document.getElementById('login-password').value;
    const terms = document.getElementById('login-terms').checked;
    const errorEl = document.getElementById('login-error');

    errorEl.style.display = 'none';

    if (!loginId || !password) {
        errorEl.textContent = 'Harap isi ID (NIM/Email) dan Password!';
        errorEl.style.display = 'block'; return;
    }
    if (!terms) {
        errorEl.textContent = 'Anda harus menyetujui Syarat & Ketentuan!';
        errorEl.style.display = 'block'; return;
    }

    let users = JSON.parse(localStorage.getItem('app_users')) || [];

    // Migrasi data akun tunggal lama ke format database baru (Hanya berjalan sekali jika diperlukan)
    const legacyNim = localStorage.getItem('reg_nim');
    if (legacyNim && users.length === 0) {
        users.push({
            name: localStorage.getItem('reg_name'),
            nim: legacyNim,
            email: localStorage.getItem('reg_email'),
            password: localStorage.getItem('reg_password'),
            gender: localStorage.getItem('reg_gender')
        });
        localStorage.setItem('app_users', JSON.stringify(users));
    }

    // Proses Pencocokan Kredensial
    const validUser = users.find(u => (u.nim === loginId || u.email === loginId) && u.password === password);

    if (validUser) {
        document.getElementById('login-id').value = '';
        document.getElementById('login-password').value = '';
        document.getElementById('login-terms').checked = false;
        
        // Simpan Status Login & Data Akun yang sedang aktif (Current User)
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('currentUser', JSON.stringify(validUser));
        
        navigateTo('section-dashboard');
    } else {
        errorEl.textContent = 'ID atau Password salah! (Pastikan data sesuai saat pendaftaran)';
        errorEl.style.display = 'block';
    }
}

async function handleForgotPassword() {
    let users = JSON.parse(localStorage.getItem('app_users')) || [];

    if (users.length === 0) {
        await appAlert('Tidak Ditemukan', 'Belum ada akun terdaftar di sistem ini.', 'error'); 
        return;
    }

    const input = await appPrompt('Verifikasi Data', 'Masukkan Email atau NIM/NIDN Anda untuk mencari akun:');
    if (input === null || input.trim() === '') return;

    const userIndex = users.findIndex(u => u.nim === input || u.email === input);

    if (userIndex !== -1) {
        const newPwd = await appPrompt('Ganti Password', 'Data cocok! Masukkan Password Baru (min. 6 karakter):', 'password');
        if (newPwd && newPwd.trim().length >= 6) {
            users[userIndex].password = newPwd.trim();
            localStorage.setItem('app_users', JSON.stringify(users));
            await appAlert('Berhasil', 'Password berhasil diperbarui! Silakan login.', 'success');
        } else if (newPwd !== null) {
            await appAlert('Gagal', 'Password terlalu pendek. Proses dibatalkan.', 'error');
        }
    } else {
        await appAlert('Gagal Verifikasi', 'Email atau NIM/NIDN tidak sesuai dengan sistem.', 'error');
    }
}

async function updatePassword() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) return;

    const newPwd = await appPrompt('Ganti Password', 'Masukkan Password Baru (minimal 6 karakter):', 'password');
    if (newPwd === null) return; 
    if (newPwd.length < 6) { 
        await appAlert('Perhatian', 'Password baru minimal 6 karakter!', 'warning'); return; 
    }

    const confirmPwd = await appPrompt('Konfirmasi', 'Ketik ulang Password Baru Anda:', 'password');
    if (confirmPwd === null) return; 
    if (newPwd !== confirmPwd) { 
        await appAlert('Validasi Gagal', 'Password baru dan konfirmasi tidak cocok!', 'error'); return; 
    }

    // Perbarui di database multi-akun
    let users = JSON.parse(localStorage.getItem('app_users')) || [];
    const userIndex = users.findIndex(u => u.nim === currentUser.nim);
    if (userIndex !== -1) {
        users[userIndex].password = newPwd;
        localStorage.setItem('app_users', JSON.stringify(users));
    }

    // Perbarui sesi aktif saat ini
    currentUser.password = newPwd;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));

    await appAlert('Sukses', 'Password Anda berhasil diperbarui!', 'success');
}

async function logout() {
    const isConfirm = await appConfirm('Konfirmasi Keluar', 'Apakah Anda yakin ingin keluar dari akun ini?');
    if (isConfirm) {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('currentSection'); 
        localStorage.removeItem('currentUser'); 
        
        // Memuat ulang halaman agar seluruh riwayat form pengguna sebelumnya terhapus dari layar
        window.location.reload(); 
    }
}

// =====================================================
// ABSENSI & KAMERA
// =====================================================
let cameraStream = null;

function startCamera() {
    if (cameraStream) return;
    navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
            cameraStream = stream;
            document.getElementById('webcam').srcObject = stream;
        })
        .catch(async err => {
            await appAlert('Akses Ditolak', 'Tidak dapat mengakses kamera. Pastikan Anda telah memberi izin akses pada browser.', 'error');
        });
}

async function takeSelfie() {
    const video   = document.getElementById('webcam');
    const canvas  = document.getElementById('photo-canvas');
    const preview = document.getElementById('selfie-preview');

    if (!cameraStream) { await appAlert('Perhatian', 'Harap buka kamera terlebih dahulu!', 'warning'); return; }

    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.scale(-1, 1);
    ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);

    const dataURL = canvas.toDataURL('image/png');
    preview.src           = dataURL;
    preview.style.display = 'block';
    localStorage.setItem('selfieAbsensi', dataURL);

    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
    await appAlert('Berhasil', 'Foto Selfie berhasil diambil dan disimpan sementara.', 'success');
}

function uploadAbsensiPhoto(input) {
    if (!input.files || !input.files[0]) return;
    const reader = new FileReader();
    reader.onload = async function (e) {
        const preview         = document.getElementById('selfie-preview');
        preview.src           = e.target.result;
        preview.style.display = 'block';
        localStorage.setItem('selfieAbsensi', e.target.result);
        await appAlert('Berhasil', 'Foto absensi berhasil diunggah dari galeri!', 'success');
    };
    reader.readAsDataURL(input.files[0]);
}

async function checkNIM() {
    const inputNIM = document.getElementById('absensi-nim').value.trim();
    const statusEl = document.getElementById('nim-status');
   const currentUser = JSON.parse(localStorage.getItem('currentUser')) || {};
    const savedNIM = currentUser.nim;
    const savedName = currentUser.name;

    if (!inputNIM) { await appAlert('Perhatian', 'Harap masukkan NIM/NIDN pada kolom teks!', 'warning'); return; }

    if (inputNIM === savedNIM) {
        statusEl.textContent = ' ✅ NIM/NIDN ditemukan: ' + savedName;
        statusEl.className = 'success';
        statusEl.style.display = 'block';
    } else {
        statusEl.textContent = ' ❌ NIM/NIDN Belum Terdaftar';
        statusEl.className = 'error';
        statusEl.style.display = 'block';
    }
}

async function submitAbsensi() {
    const nim = document.getElementById('absensi-nim').value.trim();
    const absType = document.querySelector('input[name="abs_type"]:checked');
    const selfie = localStorage.getItem('selfieAbsensi');
    
   const currentUser = JSON.parse(localStorage.getItem('currentUser')) || {};
    const savedNIM = currentUser.nim || '';
    const savedName = currentUser.name || 'Pengguna';
    const savedGender = currentUser.gender || '';
    const resultEl = document.getElementById('absensi-result');

    if (!nim) { await appAlert('Perhatian', 'Harap masukkan NIM/NIDN Anda!', 'warning'); return; }
    if (!absType) { await appAlert('Perhatian', 'Harap pilih status absen (Masuk / Keluar)!', 'warning'); return; }
    if (!selfie) { await appAlert('Perhatian', 'Harap lakukan Selfie atau unggah foto terlebih dahulu!', 'warning'); return; }
    if (nim !== savedNIM) { await appAlert('Validasi Gagal', 'NIM/NIDN tidak cocok! Harap klik tombol Cek terlebih dahulu.', 'error'); return; }

   const now = new Date();
    const currentDay = now.getDay();
    const currentHour = now.getHours();

    // 1. Validasi Hari Libur (Minggu)
    if (currentDay === 0) {
        await appAlert('Gym Tutup', 'Gym FT-UMJ tutup pada hari Minggu dan Libur Nasional.', 'error');
        return;
    }

    // 2. Validasi Jam Operasional
    if (currentDay >= 1 && currentDay <= 5) {
        // Senin - Jumat: 08.00 - 16.00 WIB
        if (currentHour < 8 || currentHour >= 16) {
            await appAlert('Di Luar Jam Operasional', 'Jam operasional gym Senin-Jumat adalah 08.00 - 16.00 WIB.', 'error');
            return;
        }
    } else if (currentDay === 6) {
        // Sabtu: 08.00 - 13.00 WIB
        if (currentHour < 8 || currentHour >= 13) {
            await appAlert('Di Luar Jam Operasional', 'Jam operasional gym hari Sabtu adalah 08.00 - 13.00 WIB.', 'error');
            return;
        }
    }

    // 3. Validasi Sesi Khusus Gender (Hanya berlaku Senin-Jumat)
    if (currentDay >= 1 && currentDay <= 5) {
        if (savedGender === 'Laki-laki') {
            const allowedMaleDays = [1, 2, 4]; // Senin, Selasa, Kamis
            if (!allowedMaleDays.includes(currentDay)) {
                await appAlert('Jadwal Tidak Sesuai', 'Jadwal gym khusus Laki-Laki hanya pada hari Senin, Selasa, dan Kamis.', 'error');
                return;
            }
        } else if (savedGender === 'Perempuan') {
            const allowedFemaleDays = [3, 5]; // Rabu, Jumat
            if (!allowedFemaleDays.includes(currentDay)) {
                await appAlert('Jadwal Tidak Sesuai', 'Jadwal gym khusus Perempuan hanya pada hari Rabu dan Jumat.', 'error');
                return;
            }
        }
    }

    const waktu = new Date().toLocaleString('id-ID');
    
    resultEl.style.display = 'block';
    resultEl.style.background = '#dcfce7';
    resultEl.style.border = '1px solid #16a34a';
    resultEl.style.color = '#15803d';
    resultEl.innerHTML = `
        ✅ Absensi <strong>${absType.value}</strong> berhasil dicatat!<br>
        Nama: <strong>${savedName}</strong><br>
        Waktu: <strong>${waktu}</strong>
    `;
    
    document.getElementById('absensi-nim').value = '';
    absType.checked = false;
    localStorage.removeItem('selfieAbsensi');
    document.getElementById('selfie-preview').style.display = 'none';
    document.getElementById('nim-status').style.display = 'none';
}

// =====================================================
// PROFIL FISIK
// =====================================================
async function saveProfile() {
    const weight = document.getElementById('input-weight').value;
    const height = document.getElementById('input-height').value;
    
    // Ambil data user yang sedang login
    let currentUser = JSON.parse(localStorage.getItem('currentUser'));
    if (!currentUser) return;

    // Perbarui data di sesi aktif
    currentUser.weight = weight;
    currentUser.height = height;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));

    // Perbarui data di database keseluruhan (app_users) agar tidak hilang saat logout
    let users = JSON.parse(localStorage.getItem('app_users')) || [];
    const userIndex = users.findIndex(u => u.nim === currentUser.nim);
    if (userIndex !== -1) {
        users[userIndex].weight = weight;
        users[userIndex].height = height;
        localStorage.setItem('app_users', JSON.stringify(users));
    }

    await appAlert('Sukses', 'Data fisik profil Anda berhasil disimpan!', 'success');
}

function previewPhoto(input) {
    if (!input.files || !input.files[0]) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        const dataUrl = e.target.result;
        document.getElementById('profile-img').src = dataUrl;
        
        // Ambil data user yang sedang login
        let currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (currentUser) {
            // Perbarui foto di sesi aktif
            currentUser.photo = dataUrl;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Perbarui foto di database keseluruhan (app_users)
            let users = JSON.parse(localStorage.getItem('app_users')) || [];
            const userIndex = users.findIndex(u => u.nim === currentUser.nim);
            if (userIndex !== -1) {
                users[userIndex].photo = dataUrl;
                localStorage.setItem('app_users', JSON.stringify(users));
            }
        }
    };
    reader.readAsDataURL(input.files[0]);
}

// =====================================================
// UPLOAD FOTO OTOT, MANEKIN & GERAKAN
// =====================================================
function readAndCompressImage(file, maxWidth, quality, callback) {
    const reader = new FileReader();
    reader.onload = function (e) {
        const dataURL = e.target.result;
        if (file.type === 'image/svg+xml') { callback(dataURL); return; }

        const img = new Image();
        img.onload = function () {
            let w = img.width, h = img.height;
            if (w > maxWidth) {
                h = Math.round(h * (maxWidth / w));
                w = maxWidth;
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            callback(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = function () { callback(dataURL); };
        img.src = dataURL;
    };
    reader.readAsDataURL(file);
}

function showMuscleImage(key, dataURL) {
    const img = document.getElementById('otot-img-' + key);
    if (!img) return;
    img.src = dataURL;
    img.style.display = 'block';
    const box = img.closest('.muscle-img-box');
    const placeholder = box ? box.querySelector('.muscle-img-placeholder-text') : null;
    if (placeholder) placeholder.style.display = 'none';
}

function uploadMuscleImage(inputEl, key) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    readAndCompressImage(file, 500, 0.85, function (dataURL) {
        localStorage.setItem('muscleImg_' + key, dataURL);
        showMuscleImage(key, dataURL);
    });
    inputEl.value = '';
}

function showMannequinImage(dataURL) {
    const img = document.getElementById('mannequin-img');
    if (!img) return;
    img.src = dataURL;
    img.style.display = 'block';
    img.parentElement.classList.add('has-image');
    const placeholder = img.nextElementSibling;
    if (placeholder) placeholder.style.display = 'none';
}

function uploadMannequinImage(inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    readAndCompressImage(file, 700, 0.85, function (dataURL) {
        localStorage.setItem('muscleImg_manekin', dataURL);
        showMannequinImage(dataURL);
    });
    inputEl.value = '';
}

function loadSavedMuscleImages() {
    ['perut', 'dada', 'bahu', 'lengan', 'kaki', 'back'].forEach(function (key) {
        const saved = localStorage.getItem('muscleImg_' + key);
        if (saved) showMuscleImage(key, saved);
    });
    const manekin = localStorage.getItem('muscleImg_manekin');
    if (manekin) showMannequinImage(manekin);
}

function showExerciseImage(key, dataURL) {
    const img = document.getElementById('exImg-' + key);
    if (!img) return;
    img.src = dataURL;
    img.style.display = 'block';
    const box = img.closest('.exercise-img-box');
    if (box) {
        box.classList.add('has-image');
        const placeholder = box.querySelector('.exercise-img-placeholder-text');
        if (placeholder) placeholder.style.display = 'none';
    }
}

function uploadExerciseImage(inputEl, key) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    readAndCompressImage(file, 700, 0.85, function (dataURL) {
        localStorage.setItem('exerciseImg_' + key, dataURL);
        showExerciseImage(key, dataURL);
    });
    inputEl.value = '';
}

// =====================================================
// DATA LATIHAN 
// =====================================================
const workoutData = {
    dada: {
        title: 'Latihan Dada',
        exercises: [
            { name: 'Bench Press (Kekuatan)', img: 'aset/Bench press.jpg', steps: ['Berbaring di bangku.', 'Pegang barbel di atas dada.', 'Turunkan ke dada, lalu angkat kembali. Ulangi 3 set × 8–12 repetisi.'] },
            { name: 'Dumbbell Press (Kekuatan)', img: 'aset/Dumbbell Press.jpg', steps: ['Berbaring di bangku.', 'Pegang dumbbell di atas dada.', 'Turunkan ke samping, lalu angkat kembali. Ulangi 3 set × 8–12 repetisi.'] },
            { name: 'Cable Fly (Muscle Building)', img: 'aset/Cable fly.jpg', steps: ['Berdiri dengan kaki selebar bahu.', 'Pegang rope handle di samping tubuh.', 'Angkat ke depan setinggi dada. Ulangi 3 set × 12–15 repetisi.'] }
        ]
    },
    perut: {
        title: 'Latihan Perut',
        exercises: [
            { name: 'Crunch (Kekuatan)', img: 'aset/Crunch.jpg', steps: ['Berbaring di lantai, lengan di belakang kepala, tekuk lutut.', 'Angkat kepala dan bahu ke arah lutut.', 'Ulangi 3 set × 12–15 repetisi.'] },
            { name: 'Leg Raise (Kekuatan)', img: 'aset/Leg Raise.jpg', steps: ['Berbaring di lantai.', 'Angkat kedua kaki lurus ke atas, lalu turunkan perlahan.', 'Ulangi 3 set × 12–15 repetisi.'] },
            { name: 'Plank (Muscle Building)', img: 'aset/plank.jpg', steps: ['Posisi tengkurap, tumpukan badan pada ujung kaki dan kedua siku.', 'Jaga tubuh tetap lurus dari kepala hingga tumit.', 'Tahan 30–60 detik. Ulangi 2–3 set.'] }
        ]
    },
    lengan: {
        title: 'Latihan Lengan',
        exercises: [
            { name: 'Bicep Curl (Kekuatan)', img: 'aset/Bicep Curl.jpg', steps: ['Pegang dumbbell dengan kedua tangan, telapak menghadap ke atas.', 'Tekuk siku untuk mengangkat beban ke arah bahu.', 'Turunkan perlahan. Ulangi 3 set × 8–12 repetisi.'] },
            { name: 'Tricep Extension (Kekuatan)', img: 'aset/Tricep Extension.jpg', steps: ['Berdiri dengan kaki selebar bahu, pegang dumbbell di atas kepala.', 'Turunkan ke belakang kepala, lalu angkat kembali.', 'Ulangi 3 set × 12–15 repetisi.'] },
            { name: 'Hammer Curl (Muscle Building)', img: 'aset/hammer curl.jpg', steps: ['Pegang dumbbell, telapak tangan menghadap ke dalam.', 'Tekuk siku untuk mengangkat beban ke arah bahu.', 'Turunkan perlahan. Ulangi 3 set × 8–12 repetisi.'] },
            { name: 'Tricep Dips (Muscle Building)', img: 'aset/Tricep Dips.jpg', steps: ['Duduk di tepi bangku, kedua tangan memegang sisi bangku di samping pinggul.', 'Geser tubuh ke depan hingga menggantung, tekuk siku untuk menurunkan tubuh.', 'Dorong kembali ke posisi awal hingga lengan lurus. Ulangi 3 set × 12–15 repetisi.'] },
            { name: 'Arms Open (Flexibility)', img: 'aset/Lengan Membuka.jpg', steps: ['Berdiri tegak dengan kaki selebar bahu, kedua lengan lurus di samping tubuh.', 'Buka kedua lengan ke samping selebar mungkin, tahan 2–3 detik.', 'Kembalikan lengan ke posisi awal perlahan. Ulangi 3 set × 10–15 repetisi.'] }
        ]
    },
    kaki: {
        title: 'Latihan Kaki',
        exercises: [
            { name: 'Lunges (Kekuatan)', img: 'aset/Lunges.jpg', steps: ['Berdiri dengan kaki selebar bahu.', 'Langkahkan satu kaki ke depan, tekuk kedua lutut.', 'Kembali ke posisi awal. Ulangi 3 set × 8–12 repetisi (kanan & kiri).'] },
            { name: 'Interval Sprint (Kardio)', img: 'aset/Interval Sprint.jpg', steps: ['Berlari sprint di treadmill intensitas tinggi selama 30 detik.', 'Istirahat jalan santai 60 detik.', 'Ulangi 8–12 kali.'] },
            { name: 'Hill Climbing (Muscle Building)', img: 'aset/Hill Climbing.jpg', steps: ['Atur kemiringan treadmill 10–15%.', 'Berjalan/berlari dengan intensitas sedang.', 'Lakukan 3 set × 12–15 menit, istirahat 60 detik antar set.'] },
            { name: 'Resistance Cycling (Muscle Building)', img: 'aset/Resistance Cycling.jpg', steps: ['Naiki indoor cycling bike, atur ketinggian sadel sesuai tinggi badan.', 'Atur resistensi ke level sedang-tinggi, lalu bersepeda dengan intensitas stabil.', 'Gunakan Indoor Cycling Bike. Ulangi 3 set × 12–15 repetisi.'] },
            { name: 'Calf Stretch (Flexibility)', img: 'aset/Calf Stretch.jpg', steps: ['Duduk di atas indoor cycling bike dengan posisi nyaman.', 'Regangkan kaki ke depan, lalu tarik tumit ke arah pantat secara perlahan.', 'Tahan beberapa detik lalu kembali ke posisi semula. Ulangi sebanyak 3 set × 10–15 repetisi.'] }
        ]
    },
    bahu: {
        title: 'Latihan Bahu',
        exercises: [
            { name: 'Overhead Press (Kekuatan)', img: 'aset/Shoulder Press.jpg', steps: ['Berdiri atau duduk tegak.', 'Pegang barbell/dumbbell setinggi bahu.', 'Angkat ke atas kepala hingga lengan lurus, lalu turunkan. Ulangi 3 set × 8–12 repetisi.'] },
            { name: 'Lateral Raise (Muscle Building)', img: 'aset/Lateral Raise.jpg', steps: ['Berdiri dengan kaki selebar bahu, pegang dumbbell di samping tubuh.', 'Angkat kedua lengan ke samping hingga setinggi bahu.', 'Turunkan perlahan. Ulangi 3 set × 12–15 repetisi.'] },
            { name: 'Arnold Press (Kekuatan)', img: 'aset/Upright Row.jpg', steps: ['Posisi berdiri, buka kaki selebar bahu.', 'Tarik cable dari bawah sampai setinggi bahu dengan tarik kedalam.', 'Turunkan ke posisi awal. Ulangi 3 set × 10–12 repetisi.'] },
            { name: 'Shoulder Fly (Muscle Building)', img: 'aset/Shoulder Fly.jpg', steps: ['Berdiri dengan kaki terbuka selebar bahu, pegang dumbbell di samping tubuh.', 'Angkat kedua lengan ke samping secara bersamaan hingga setinggi bahu, siku sedikit ditekuk.', 'Turunkan perlahan ke posisi awal. Ulangi sebanyak 3 set × 12–15 repetisi.'] }
        ]
    },
    back: {
        title: 'Latihan Otot Punggung',
        exercises: [
            { name: 'Pull Up (Kekuatan)', img: 'aset/Pull up.jpg', steps: ['Genggam bar dengan posisi tangan sedikit lebih lebar dari bahu (overhand grip).', 'Gantungkan tubuh, aktifkan otot inti (core), dan tarik belikat ke bawah (depresi skapula). Tarik dada kamu menuju bar—fokuskan menarik dengan siku, bukan dengan otot bicep.', 'Turunkan tubuh secara perlahan (kontrol fase eksentrik) hingga tangan kembali lurus. Set & Reps: 3 Set × 6–10 Repetisi.'] },
            { name: 'Lat Pulldown (Kekuatan)', img: 'aset/Lat pulldown.jpg', steps: ['Duduk di mesin, sesuaikan bantalan paha agar kaki mengunci rapat ke lantai. Genggam bar sedikit lebih lebar dari bahu.', 'Condongkan badan sedikit ke belakang (sekitar 10–15 derajat). Tarik bar ke arah dada bagian atas sambil membusungkan dada. Bayangkan kamu ingin memasukkan siku ke dalam kantong celana belakang.', 'Lepaskan beban ke atas secara perlahan hingga otot punggung terasa tertarik penuh (stretch). Set & Reps: 3 Set × 8–12 Repetisi.'] },
            { name: 'Cable Rows (Muscle Building)', img: 'aset/Cable rows.jpg', steps: ['Duduk menghadap mesin, letakkan kaki pada pijakan dengan lutut sedikit menekuk. Genggam handle (disarankan menggunakan close-grip V-bar), tegakkan punggung, dan busungkan dada.', 'Tarik handle menuju perut bagian bawah. Saat menarik, remas/jepit belikat kamu di posisi akhir secara maksimal.', 'Set & Reps: 3 Set × 10–12 Repetisi.'] },
            { name: 'Dumbell Rows (Muscle Building)', img: 'aset/dumbell rows.jpg', steps: ['Tempatkan satu lutut dan satu tangan di atas bangku (bench) sebagai tumpuan. Kaki satunya menapak kuat di lantai. Punggung harus lurus sejajar lantai.', 'Pegang dumbbell dengan tangan yang bebas, biarkan menggantung lurus ke bawah. Tarik dumbbell ke arah pinggul (bukan ke dada). Pastikan siku bergerak ke atas dan ke belakang mendekati badan.', 'Turunkan dumbbell perlahan hingga otot punggung terasa meregang. Set & Reps: 3 Set × 8–12 Repetisi per sisi lengan.'] }
        ]
    }
};

function showWorkout(category) {
    const data = workoutData[category];
    if (!data) return;

    document.querySelectorAll('.muscle-card').forEach(c => c.classList.remove('active'));
    const card = document.getElementById('card-' + category);
    if (card) card.classList.add('active');

    document.getElementById('workout-title').textContent = data.title;

    const container = document.getElementById('exercise-list');
    container.innerHTML = '';
    data.exercises.forEach(ex => {
        const key     = ex.img.replace(/\.[^/.]+$/, '');
        const saved   = localStorage.getItem('exerciseImg_' + key);
        const imgSrc  = saved || ex.img;

        const div = document.createElement('div');
        div.className = 'exercise-card';
        div.innerHTML = `
            <h2>${ex.name}</h2>
            <div class="exercise-img-box">
                <img id="exImg-${key}" src="${imgSrc}" alt="${ex.name}" class="exercise-img"
                     onload="this.parentElement.classList.add('has-image');"
                     onerror="this.style.display='none';">
            </div>
            <ol>${ex.steps.map(s => `<li>${s}</li>`).join('')}</ol>
        `;
        container.appendChild(div);
    });

    navigateTo('section-latihan-detail');
}

// =====================================================
// HOVER INFO BAR PADA KARTU OTOT
// =====================================================
const muscleLabels = {
    dada:   'Otot Dada (Pectoralis Major)',
    perut:  'Otot Perut (Abs / Rectus Abdominis)',
    lengan: 'Otot Lengan (Biceps & Forearms)',
    kaki:   'Otot Kaki & Paha (Quadriceps / Calves)',
    bahu:   'Otot Bahu (Deltoid)',
    back:   'Otot Punggung (Latissimus Dorsi)'
};

function initMuscleHover() {
    const infoBar = document.getElementById('muscle-info-bar');
    if (!infoBar) return;

    document.querySelectorAll('.muscle-card').forEach(card => {
        const key = card.id.replace('card-', '');
        card.addEventListener('mouseenter', () => {
            infoBar.textContent = '💪 ' + (muscleLabels[key] || key);
            infoBar.classList.add('active-label');
        });
        card.addEventListener('mouseleave', () => {
            infoBar.textContent = '✨ Sorot atau klik kartu otot untuk mulai latihan';
            infoBar.classList.remove('active-label');
        });
    });
}

// =====================================================
// ANIMASI KLIK JADWAL
// =====================================================
function animateEl(el) {
    el.classList.remove('clicked');
    void el.offsetWidth;
    el.classList.add('clicked');
}

// =====================================================
// INIT STATE PADA SAAT HALAMAN DIMUAT (REFRESH)
// =====================================================
window.addEventListener('DOMContentLoaded', () => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    let lastSection = localStorage.getItem('currentSection');

    if (isLoggedIn) {
        // Jika sudah login, jangan biarkan di halaman publik
        if (!lastSection || lastSection === 'section-home' || lastSection === 'section-login' || lastSection === 'section-signin') {
            lastSection = 'section-dashboard';
        }
        navigateTo(lastSection);
    } else {
        // Jika belum login, pastikan hanya bisa akses halaman publik
        if (!lastSection || (lastSection !== 'section-home' && lastSection !== 'section-login' && lastSection !== 'section-signin')) {
            lastSection = 'section-home';
        }
        navigateTo(lastSection);
    }
});