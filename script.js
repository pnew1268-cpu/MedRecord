const API_BASE = "https://myrtie-clausal-anaya.ngrok-free.dev";
// ensure global namespace is available before any code runs (protects against double load)
window.app = window.app || {};
// patient sub-object may be referenced early by inline handlers
window.app.patient = window.app.patient || {};
window.app.hospital = window.app.hospital || {};

window.app = {
    user: null,
    lang: 'en',
    currentView: 'dashboard',  // Track current view for UI state
    currentPatient: null,
    currentFamilyMemberId: null, // For family member editing

    
    // ════════════════════════════════════════════════════════════════
    // CLIENT-SIDE VALIDATION UTILITIES
    // ════════════════════════════════════════════════════════════════
    validators: {
        nationalId(value) {
            if (!value) return { valid: false, message: 'National ID is required' };
            const cleaned = String(value).trim().replace(/\s/g, '');
            if (!/^\d{14}$/.test(cleaned)) {
                return { valid: false, message: 'National ID must be exactly 14 numeric digits' };
            }
            if (!/^[23]\d{13}$/.test(cleaned)) {
                return { valid: false, message: 'National ID must start with 2 or 3' };
            }
            return { valid: true, value: cleaned };
        },

        phoneNumber(value) {
            if (!value) return { valid: false, message: 'Phone number is required' };
            const cleaned = String(value).trim().replace(/\s/g, '');
            if (!/^01[0125]\d{8}$/.test(cleaned)) {
                return { valid: false, message: 'Phone must be 11 digits (e.g., 01012345678)' };
            }
            return { valid: true, value: cleaned };
        },

        email(value) {
            if (!value) return { valid: false, message: 'Email is required' };
            const trimmed = String(value).trim();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
                return { valid: false, message: 'Invalid email format' };
            }
            return { valid: true, value: trimmed };
        },

        name(value, fieldName = 'Name') {
            if (!value) return { valid: false, message: `${fieldName} is required` };
            const trimmed = String(value).trim();
            const cleaned = trimmed.replace(/\s+/g, ' ');
            if (cleaned.length < 2 || cleaned.length > 100) {
                return { valid: false, message: `${fieldName} must be 2-100 characters` };
            }
            if (!/^[a-zA-Z\s\-']{2,100}$/i.test(cleaned)) {
                return { valid: false, message: `${fieldName} must contain only letters, spaces, hyphens, and apostrophes` };
            }
            return { valid: true, value: cleaned };
        },

        password(value) {
            if (!value) return { valid: false, message: 'Password is required' };
            if (value.length < 8) {
                return { valid: false, message: 'Password must be at least 8 characters' };
            }
            if (!/[a-zA-Z]/.test(value)) {
                return { valid: false, message: 'Password must contain at least one letter' };
            }
            if (!/\d/.test(value)) {
                return { valid: false, message: 'Password must contain at least one number' };
            }
            return { valid: true };
        },

        age(value) {
            if (value === '' || value === null || value === undefined) {
                return { valid: false, message: 'Age is required' };
            }
            const age = parseInt(value);
            if (isNaN(age) || age < 1 || age > 150) {
                return { valid: false, message: 'Age must be between 1 and 150' };
            }
            return { valid: true, value: age };
        },

        dateOfBirth(value) {
            if (!value) return { valid: false, message: 'Date of birth is required' };
            const date = new Date(value);
            if (isNaN(date.getTime())) {
                return { valid: false, message: 'Invalid date format' };
            }
            if (date > new Date()) {
                return { valid: false, message: 'Date must be in the past' };
            }
            const maxDate = new Date();
            maxDate.setFullYear(maxDate.getFullYear() - 150);
            if (date < maxDate) {
                return { valid: false, message: 'Invalid date of birth' };
            }
            return { valid: true, value: date.toISOString().split('T')[0] };
        },

        gender(value) {
            const validGenders = ['', 'male', 'female', 'other'];
            if (!validGenders.includes(String(value).toLowerCase())) {
                return { valid: false, message: 'Invalid gender selection' };
            }
            return { valid: true, value: String(value).toLowerCase() };
        },

        governorate(value) {
            const validGovs = [
                "Cairo", "Giza", "Alexandria", "Dakahlia", "Red Sea", "Beheira", "Fayoum",
                "Gharbia", "Ismailia", "Menofia", "Minya", "Qalyubia", "New Valley", "Suez",
                "Aswan", "Assiut", "Beni Suef", "Port Said", "Damietta", "Sharkia", "South Sinai",
                "Kafr El Sheikh", "Matrouh", "Luxor", "Qena", "North Sinai", "Sohag"
            ];
            if (!validGovs.includes(value)) {
                return { valid: false, message: 'Invalid governorate' };
            }
            return { valid: true, value };
        },

        relationship(value) {
            const validRels = ['spouse', 'son', 'daughter', 'parent', 'sibling', 'dependent', 'other'];
            if (!validRels.includes(String(value).toLowerCase())) {
                return { valid: false, message: 'Invalid relationship' };
            }
            return { valid: true, value: String(value).toLowerCase() };
        }
    },

// Real-time input validation for patient search - FIXED
    initPatientSearchInput() {
        const nationalIdInput = document.getElementById('patientSearchInput');
        if (!nationalIdInput) return; // Guard against missing element
        
        // Real-time cleaning: only digits, max 14
        nationalIdInput.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '').slice(0, 14);
            e.target.value = value;
            
            // Live validation feedback (green/red border)
            const result = app.validators.nationalId(value);
            nationalIdInput.style.borderColor = result.valid ? '#10b981' : '#ef4444';
            
            if (!result.valid && value.length >= 5) { // Show toast after typing some digits
                app.ui.toast(result.message, 'error');
            }
        });
        
        // Final validation on blur
        nationalIdInput.addEventListener('blur', () => {
            const result = app.validators.nationalId(nationalIdInput.value);
            nationalIdInput.style.borderColor = result.valid ? '#10b981' : '#ef4444';
            if (!result.valid && nationalIdInput.value) {
                app.ui.toast(result.message, 'error');
            }
        });
        
        // Reset border on focus
        nationalIdInput.addEventListener('focus', () => {
            nationalIdInput.style.borderColor = '';
        });
    },
    
    // -----------------------------------------------------------------------
    // helper used across doctor workspace when patient object comes back from API
    // -----------------------------------------------------------------------
    renderPatientData: function(patient) {
        if (!patient) return;
        const nameElement = document.getElementById("patientName");
        if (nameElement) nameElement.innerText = patient.name || "";
        
        const phoneElement = document.getElementById("patientPhone");
        if (phoneElement) phoneElement.innerText = patient.phone || "";
    },

    translations: {
        en: {
            lang_name: "Arabic", login_title: "Welcome Back", national_id: "National ID",
            login_id_label: "Phone Number or National ID",
            password: "Password", login_btn: "Login", no_account: "Don't have an account?",
            register_link: "Register here", register_title: "Create Account", role: "Role",
            role_patient: "Patient", role_doctor: "Doctor", full_name: "Full Name",
            phone: "Phone Number", email: "Email", register_btn: "Register",
            has_account: "Already have an account?", login_link: "Login here",
            nav_dashboard: "Dashboard", my_profile: "My Profile",
            nav_messages: "Messages",
            nav_patients: "Patients", search_btn: "Search", search_patient_placeholder: "Enter Patient National ID...",
            search_doc_placeholder: "Enter Doctor Name...",
            select_doc_msg: "Select a doctor to message...",
            personal_info: "Personal Information", edit: "Edit", save: "Save", cancel: "Cancel",
            my_prescriptions: "My Prescriptions", doctor_welcome: "Welcome, Doctor",
            doctor_instruct: "Use the search bar above to find a patient by their National ID.",
            prescribe_new: "Write Prescription", medications: "Medications", notes: "Doctor's Notes",
            send_prescription: "Send Prescription", no_prescriptions: "No prescriptions found.",
            prescribed_by: "Prescribed by Dr. ", patient_workspace: "Patient Workspace",
            prescriptions_upload: "Upload Medical File",
            upload_sync_btn: "Upload & Sync",
            get_directions: "Get Directions",
            patient_status: "Medical Status",
            back_to_search: "Back to Search",
            approve: "Approve", reject: "Reject", apply_doctor: "Apply for Doctor Role", license_label: "Upload License/Cert (PDF/Image)",
            status_active_verified: "Account Active & Verified",
            records_synced_msg: "Your medical records are synchronized and up to date.",
            medical_file_label: "Medical File (PDF or Image)",
            no_medical_records: "No medical records found",
            no_history: "No history.",
            switch_role: "Switch to", status_pending: "Pending", status_approved: "Approved", status_rejected: "Rejected",
            verify_title: "Verify Your Account", verify_desc: "A 4-digit code was sent to your phone/email. Enter it below:",
            verify_btn: "Verify", verify_error: "Invalid code. Please try again.", verify_success: "Account verified successfully!",
            nav_appointments: "Appointments", book_apt: "Book Appointment", date_label: "Select Date", time_label: "Select Time",
            no_apt: "No appointments scheduled.", my_appointments: "My Appointments",
            notifications: "Notifications", no_notifs: "No new notifications",
            capture_rx: "Capture Prescription", capture: "Capture",
            activate_pharmacy: "Activate real pharmacy service",
            nav_doctor_management: "Doctor Management",
            nav_hospital_profile: "Hospital Profile",
            recent_doctors: "Recently Added Doctors",
            hosp_dash_welcome: "Hospital Management Dashboard",
            message_hospital: "Message Hospital",
            back_to_hospitals: "Back to Hospitals",
        },
        ar: {
            lang_name: "English", login_title: "مرحباً بعودتك", national_id: "الرقم القومي",
            login_id_label: "رقم الهاتف أو الرقم القومي",
            password: "كلمة المرور", login_btn: "تسجيل الدخول", no_account: "ليس لديك حساب؟",
            register_link: "سجل هنا", register_title: "إنشاء حساب", role: "الدور",
            role_patient: "مريض", role_doctor: "طبيب", full_name: "الاسم الكامل",
            phone: "رقم الهاتف", email: "البريد الإلكتروني", register_btn: "تسجيل",
            has_account: "لديك حساب بالفعل؟", login_link: "سجل الدخول هنا",
            nav_dashboard: "لوحة التحكم", my_profile: "ملفي الشخصي",
            nav_messages: "الرسائل",
            nav_patients: "المرضى", search_btn: "بحث", search_patient_placeholder: "الرقم القومي للمريض...",
            search_doc_placeholder: "بحث عن طبيب...",
            select_doc_msg: "اختر طبيباً للمراسلة...",
            prescriptions_upload: "تحميل ملف طبي",
            upload_sync_btn: "رفع ومزامنة",
            get_directions: "احصل على الاتجاهات",
            patient_status: "الحالة الطبية",
            personal_info: "المعلومات الشخصية", edit: "تعديل", save: "حفظ", cancel: "إلغاء",
            my_prescriptions: "الروشتات الطبية", doctor_welcome: "مرحباً بك، دكتور",
            doctor_instruct: "البحث عن مريض بالرقم القومي للبدء.",
            prescribe_new: "كتابة روشتة جديدة", medications: "الأدوية", notes: "ملاحظات الطبيب",
            send_prescription: "إرسال الروشتة", no_prescriptions: "لا توجد روشتات.",
            prescribed_by: "وصفها د. ", patient_workspace: "ملف المريض الحالي",
            back_to_search: "العودة للبحث",
            admin_panel: "لوحة التحكم", pending_apps: "طلبات الأطباء", approve: "موافقة", 
            reject: "رفض", apply_doctor: "التقديم كطبيب", license_label: "تحميل الرخصة (PDF/صورة)",
            switch_role: "التبديل إلى", status_pending: "قيد الانتظار", status_approved: "تمت الموافقة", status_rejected: "مرفوض",
            verify_title: "تأكيد حسابك", verify_desc: "تم إرسال كود من 4 أرقام لهاتفك/بريدك. أدخله أدناه:",
            verify_btn: "تأكيد", verify_error: "الكود غير صحيح. حاول مرة أخرى.", verify_success: "تم تأكيد الحساب بنجاح!",
            notifications: "التنبيهات", no_notifs: "لا توجد تنبيهات جديدة",
            capture_rx: "التقاط صورة الروشتة", capture: "التقاط", nav_appointments: "المواعيد",
            book_apt: "حجز موعد", date_label: "التاريخ", time_label: "الوقت",
            nav_settings: "الإعدادات", nav_pharmacy: "الصيدليات",
            city: "المدينة", governorate: "المحافظة",
            search_pharmacy_placeholder: "البحث عن صيدليات...",
            pharmacy_name: "اسم الصيدلية", pharmacy_address: "العنوان", pharmacy_phone: "الهاتف",
            pharmacy_distance: "المسافة", no_pharmacies: "لا توجد صيدليات.",
            activate_pharmacy: "تفعيل خدمة الصيدلية الحقيقية",
            nav_hospital: "المستشفيات", nav_doctors: "الأطباء",
            nav_doctor_management: "إدارة الأطباء",
            nav_hospital_profile: "ملف المستشفى",
            recent_doctors: "الأطباء المضافون حديثاً",
            hosp_dash_welcome: "لوحة إدارة المستشفى",
            message_hospital: "مراسلة المستشفى",
            back_to_hospitals: "العودة للمستشفيات",
            available_doctors: "الأطباء المتاحون",
            status_active_verified: "الحساب نشط وموثق",
            records_synced_msg: "سجلاتك الطبية متزامنة ومحدثة.",
            medical_file_label: "ملف طبي (PDF أو صورة)",
            no_medical_records: "لا توجد سجلات طبية",
            no_history: "لا يوجد سجل.",
            my_appointments: "مواعيدي",
            no_apt: "لا توجد مواعيد مجدولة.",
            recent_appointments: "المواعيد الأخيرة",
            nav_doctors_patient: "البحث عن طبيب",
        }
    },

    // ─────────────────────────────────────────────────────────────
    // REAL BACKEND API - Connects to Express Server
    // ─────────────────────────────────────────────────────────────
    geo: {
        async getPosition() {
            return new Promise((resolve, reject) => {
                if (!navigator.geolocation) return reject("No geo");
                navigator.geolocation.getCurrentPosition(resolve, reject);
            });
        }
    },
    
    api: async function (endpoint, method = "GET", body = null) {
        // determine the API base url
        // priority: API_BASE > localStorage > relative
        const baseUrl = API_BASE + '/api';
        
        // build final URL; avoid duplicating "/api" if already present
        let url;
        if (endpoint.startsWith('http')) {
            url = endpoint;
        } else if (endpoint.startsWith('/api')) {
            // Already contains api prefix, replace relative /api with absolute API_BASE/api
            url = API_BASE + endpoint;
        } else {
            url = `${baseUrl}${endpoint}`;
        }

        const token = localStorage.getItem("token");
        const headers = {
            "Accept": "application/json",
            "Content-Type": "application/json"
        };
        if (token) {
            headers["Authorization"] = "Bearer " + token;
        }
        try {
            const options = { method, headers };
            if (body && method !== "GET") {
                options.body = JSON.stringify(body);
            }
            const response = await fetch(url, options);
            if (response.status === 401 || response.status === 403) {
                console.error(`API returned ${response.status}. Clearing auth.`);
                localStorage.clear();
                app.ui.showLogin();
                return null;
            }
            if (!response.ok) {
                const text = await response.text();
                console.error(`API Error ${response.status}:`, text);
                let errorMsg = `HTTP ${response.status}`;
                try {
                    const errorData = JSON.parse(text);
                    if (errorData.msg) {
                        errorMsg = errorData.msg;
                    }
                } catch (e) { /* ignore */ }
                throw new Error(errorMsg);
            }
            const data = await response.json();
            return data;
        } catch (error) {
            console.error("API Error:", error);
            throw error;  // Re-throw so caller can handle it
        }
    },


    apiUpload: async (endpoint, formData) => {
        // Accept either legacy `token` key or current `mr_token`
        const token = localStorage.getItem('mr_token') || localStorage.getItem('token');
        const headers = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
            console.debug('[API_UPLOAD] Attaching Authorization header');
        } else {
            console.debug('[API_UPLOAD] No token found in localStorage');
        }

        const baseUrl = API_BASE + '/api';
        
        const targetUrl = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint}`;

        try {
            const res = await fetch(targetUrl, { method: 'POST', headers, body: formData });
            const contentType = res.headers.get("content-type");
            if (!contentType || contentType.indexOf("application/json") === -1) {
                const text = await res.text();
                throw new Error(`Upload failed (${res.status}). Server returned non-JSON.`);
            }
            const data = await res.json();
            if (!res.ok) throw new Error(data.msg || data.message || 'Upload failed');
            return data;
        } catch (err) {
            app.ui.toast(err.message, 'error');
            throw err;
        }
    },

    notifications: {
        list: [],
        async load() {
            try {
                const data = await app.api('/api/notifications');
                this.list = data;
                this.updateUI();
            } catch (err) {}
        },
        updateUI() {
            const badge = document.getElementById('notifBadge');
            const listContainer = document.getElementById('notifList');
            if (!badge || !listContainer) return;

            const unread = this.list.filter(n => !n.isRead).length;
            if (unread > 0) {
                badge.textContent = unread;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }

            if (this.list.length === 0) {
                listContainer.innerHTML = `<p style="text-align:center; padding:20px; font-size:12px; color:var(--text-muted);" data-i18n="no_notifs">${app.translations[app.lang].no_notifs}</p>`;
                return;
            }

            listContainer.innerHTML = this.list.map(n => {
                let extra = '';
                // If notification includes a partner id (patient or sender) show chat button
                const partnerId = (n.meta && (n.meta.patientId || n.meta.senderId)) || null;
                if (partnerId) {
                    extra = `<button class="btn secondary-btn small" onclick="event.stopPropagation(); app.notifications.markRead('${n.id || n._id}'); app.ui.showView('messages'); app.messaging.openConversation('${partnerId}')">Chat</button>`;
                }
                return `
                <div class="notif-item ${n.isRead ? '' : 'unread'}" data-index="${this.list.indexOf(n)}">
                    <div style="font-size:12px; font-weight:600;">${n.message}</div>
                    <div style="font-size:10px; color:var(--text-muted); margin-top:4px;">${new Date(n.createdAt || n.date).toLocaleString()}</div>
                    ${extra}
                </div>
            `;
            }).join('');
            // attach click handlers to support inline expansion
            listContainer.querySelectorAll('.notif-item').forEach(el => {
                el.addEventListener('click', async (evt) => {
                    const idx = el.getAttribute('data-index');
                    if (idx === null) return;
                    const n = this.list[idx];
                    // mark read
                    await app.notifications.markRead(n.id || n._id);
                    // if it's a message notification, fetch conversation and show below
                    if (n.type === 'message' && n.meta && n.meta.senderId) {
                        // prevent duplicate panels
                        if (el.querySelector('.notif-conversation')) return;
                        try {
                            const msgs = await app.api(`/messages/${n.meta.senderId}`);
                            const convHtml = `<div class="notif-conversation" style="border:1px solid var(--border); padding:8px; margin-top:4px; background:var(--bg);">
                                ${msgs.map(m => `<div style="margin-bottom:4px;"><strong>${m.senderId === app.user.id ? 'You' : 'Doctor'}:</strong> ${m.content}</div>`).join('')}
                            </div>`;
                            el.insertAdjacentHTML('beforeend', convHtml);
                        } catch (err) {
                            console.error('Failed to load conversation for notification', err);
                        }
                    }
                });
            });
        },
        async markRead(id) {
            try {
                await app.api(`/notifications/${id}/read`, 'PUT');
                this.load();
            } catch (err) {}
        }
    },

    profile: {
        triggerUpload() {
            // Allow profile picture change only from the Profile view.
            if (app.currentView !== 'profile') {
                // In other views just display the full image if present.
                if (app.user && app.user.profilePic) return window.open(app.user.profilePic, '_blank');
                return app.ui.toast('Open Profile to change avatar', 'info');
            }
            document.getElementById('profilePicInput').click();
        },
        async handleUpload(e) {
            const file = e.target.files[0];
            if (!file) return;
            
            const allowed = ['image/jpeg', 'image/png', 'image/jpg'];
            if (!allowed.includes(file.type)) return app.ui.toast("Only JPG and PNG are allowed", "error");
            if (file.size > 2 * 1024 * 1024) return app.ui.toast("File too large (max 2MB)", "error");

            const formData = new FormData();
            formData.append('file', file);

            try {
                const data = await app.apiUpload('/users/upload', formData);
                await app.api('/api/users/profile', 'PUT', { profilePic: data.url });
                app.user.profilePic = data.url;
                app.profile.updateDisplay();
                app.ui.toast("Avatar updated", "success");
            } catch (err) { }
        },
        updateDisplay() {
            const headerAvatar = document.getElementById('headerAvatar');
            if (!headerAvatar || !app.user) return;
            const pic = app.user.profilePic;
            if (pic) {
                headerAvatar.innerHTML = `<img src="${pic}" alt="Profile">`;
            } else {
                headerAvatar.textContent = app.user.name ? app.user.name.charAt(0).toUpperCase() : '?';
            }
            const heros = ['heroAvatar', 'heroAvatarDoc'];
            heros.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerHTML = pic ? `<img src="${pic}">` : (app.user && app.user.name ? app.user.name.charAt(0) : '');
            });
        },
        async saveGeneralSettings() {
            const name = document.getElementById('profName')?.value;
            const phone = document.getElementById('profPhone')?.value;
            const email = document.getElementById('profEmail')?.value;
            const city = document.getElementById('profCity')?.value;
            try {
                const payload = { name, phone, email, city };
                // include clinic address when present in form
                const clinic = document.getElementById('profClinic')?.value;
                if (clinic !== undefined) payload.clinicAddress = clinic;

                const updated = await app.api('/api/users/profile', 'PUT', payload);
                app.user = updated;
                app.ui.toast("Profile updated successfully.", "success");
                app.ui.renderProfile();
            } catch (err) { app.ui.toast(err.message || "Failed to save", "error"); }
        },
        async saveDocSettings() {
            const specialization = document.getElementById('profSpecialization').value;
            const clinicAddress = document.getElementById('profClinic').value;
            const contactInfo = document.getElementById('profContact').value;
            try {
                const updated = await app.api('/api/profile', 'PUT', { specialization, clinicAddress, contactInfo });
                app.user = updated;
                app.ui.toast("Professional info updated", "success");
            } catch (err) { app.ui.toast("Failed to save", "error"); }
        },
        async uploadProfessionalDocs() {
            const cvFile = document.getElementById('doctorCvFile')?.files[0];
            const certFile = document.getElementById('doctorCertFile')?.files[0];
            
            if (!cvFile && !certFile) return app.ui.toast("Select a file to upload", "info");

            try {
                const updates = {};
                if (cvFile) {
                    const formData = new FormData();
                    formData.append('file', cvFile);
                    const data = await app.apiUpload('/users/upload', formData);
                    updates.licenseIdUrl = data.url; // Use as primary doc
                }
                if (certFile) {
                    const formData = new FormData();
                    formData.append('file', certFile);
                    const data = await app.apiUpload('/users/upload', formData);
                    updates.certificatesUrls = [data.url];
                }
                
                await app.api('/api/profile', 'PUT', updates);
                app.ui.toast("Documents synced", "success");
                app.ui.renderProfile();
            } catch (err) { }
        }
    },

    auth: {
        // helper getters previously in authManager.js
        getToken() { return localStorage.getItem("token"); },
        getRole() { return localStorage.getItem("userRole"); },
        isDoctor() { return this.getRole() === "doctor"; },
        isLoggedIn() { return !!this.getToken(); },

        async init() {
            // Register Service Worker for PWA
            if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                    navigator.serviceWorker.register('/sw.js').then(reg => {
                        console.log('SW registered');
                    }).catch(err => {
                        console.error('SW registration failed:', err);
                    });
                });
            }

            // Initialize patient search input validation
            app.initPatientSearchInput();

            // specializations are initialized on DOMContentLoaded via app.specializations.init()

            // fetch any runtime configuration (e.g. external landing page)
            try {
                const cfg = await app.api('/config', 'GET');
                app.config = cfg || {};
                // show developer/testing banner if appropriate
                if (app.config.devMode) {
                    // persistent banner at top of page
                    const existing = document.getElementById('devModeBanner');
                    if (!existing) {
                        const banner = document.createElement('div');
                        banner.id = 'devModeBanner';
                        banner.style.cssText = 'background:#ffcc00;color:#000;padding:6px;text-align:center;font-weight:600;';
                        banner.textContent = '⚠️ WARNING: Application running in DEVELOPMENT / TESTING MODE';
                        document.body.insertBefore(banner, document.body.firstChild);
                    }
                }
            } catch (e) {
                app.config = {};
            }

            // Check if user has a valid token and verify it with the server
            const token = localStorage.getItem('mr_token');
            if (token) {
                try {
                    const fullProfile = await app.api('/api/users/profile', 'GET');
                    // merge with any existing basic user data
                    app.user = { ...app.user, ...fullProfile };
                    app.ui.showApp();
                } catch (err) {
                    // token invalid or expired
                    localStorage.removeItem('mr_token');
                    app.ui.showLogin();
                }
            } else {
                // No token – redirect to configured external registration page if present
                if (app.config && app.config.externalRegistrationUrl) {
                    window.location.href = app.config.externalRegistrationUrl;
                    return;
                }
                app.ui.showLogin();
            }
        },


        updateRegisterUI() {
            const role = document.getElementById('regRole')?.value || '';
            const doctorFields = document.getElementById('doctorFields');
            const hospitalFields = document.getElementById('hospitalFields');
            const personalFields = document.getElementById('personalFields');
            const nationalIdGroup = document.getElementById('nationalIdGroup');
            
            const licenseInput = document.getElementById('regLicenseId');
            const certificatesInput = document.getElementById('regCertificates');
            const hospitalAddress = document.getElementById('regHospitalAddress');
            const hospitalDoc = document.getElementById('regHospitalDocument');
            const regId = document.getElementById('regId');

            // Reset visibility
            doctorFields?.classList.add('hidden');
            hospitalFields?.classList.add('hidden');
            personalFields?.classList.remove('hidden');
            nationalIdGroup?.classList.remove('hidden');
            
            // Remove required from all conditional fields first
            licenseInput?.removeAttribute('required');
            certificatesInput?.removeAttribute('required');
            hospitalAddress?.removeAttribute('required');
            hospitalDoc?.removeAttribute('required');
            regId?.setAttribute('required', 'required');

            if (role === 'doctor') {
                doctorFields?.classList.remove('hidden');
                licenseInput?.setAttribute('required', 'required');
                certificatesInput?.setAttribute('required', 'required');
            } else if (role === 'hospital') {
                hospitalFields?.classList.remove('hidden');
                personalFields?.classList.add('hidden');
                nationalIdGroup?.classList.add('hidden');
                
                hospitalAddress?.setAttribute('required', 'required');
                hospitalDoc?.setAttribute('required', 'required');
                regId?.removeAttribute('required');
            }
        },

        async register(e) {
            e.preventDefault();

            // ════════════════════════════════════════════════════════════════
            // DECLARE VARIABLES (At the beginning as requested)
            // ════════════════════════════════════════════════════════════════
            let idVal = null;
            let nameVal = null;
            let phoneVal = null;
            let govVal = null;
            let selectedAge = null;
            let selectedDOB = null;
            
            // Doctor-specific variables
            let selectEl = null;
            let specialization = '';
            let specialization_code = '';
            let licenseFile = null;
            let certificateFiles = null;
            
            // Hospital-specific variables
            let hospitalAddress = '';
            let hospitalDoc = null;
            
            // Raw values from common inputs
            const id = document.getElementById('regId')?.value.trim() || '';
            const name = document.getElementById('regName')?.value.trim() || '';
            const phone = document.getElementById('regPhone')?.value.trim() || '';
            const email = document.getElementById('regEmail')?.value.trim() || '';
            const password = document.getElementById('regPassword')?.value || '';
            const age = document.getElementById('regAge')?.value || '';
            const dob = document.getElementById('regDOB')?.value || '';
            const gender = document.getElementById('regGender')?.value || '';
            const city = document.getElementById('regCity')?.value.trim() || '';
            const gov = document.getElementById('regGov')?.value || '';
            const role = document.getElementById('regRole')?.value || 'patient';

            // ════════════════════════════════════════════════════════════════
            // FRONTEND VALIDATION
            // ════════════════════════════════════════════════════════════════

            // 1. National ID (Required for Patient/Doctor)
            if (role !== 'hospital') {
                idVal = app.validators.nationalId(id);
                if (!idVal.valid) {
                    app.ui.toast(idVal.message, 'error');
                    return false;
                }
            }

            // 2. Name
            nameVal = app.validators.name(name, 'Full name');
            if (!nameVal.valid) {
                app.ui.toast(nameVal.message, 'error');
                return false;
            }

            // 3. Phone
            phoneVal = app.validators.phoneNumber(phone);
            if (!phoneVal.valid) {
                app.ui.toast(phoneVal.message, 'error');
                return false;
            }

            // 4. Email (optional)
            if (email) {
                const emailVal = app.validators.email(email);
                if (!emailVal.valid) {
                    app.ui.toast(emailVal.message, 'error');
                    return false;
                }
            }

            // 5. Password
            const passVal = app.validators.password(password);
            if (!passVal.valid) {
                app.ui.toast(passVal.message, 'error');
                return false;
            }

            // 6. Age or DOB
            if (role !== 'hospital') {
                if (age) {
                    const ageVal = app.validators.age(age);
                    if (!ageVal.valid) {
                        app.ui.toast(ageVal.message, 'error');
                        return false;
                    }
                    selectedAge = ageVal.value;
                } else if (dob) {
                    const dobVal = app.validators.dateOfBirth(dob);
                    if (!dobVal.valid) {
                        app.ui.toast(dobVal.message, 'error');
                        return false;
                    }
                    selectedDOB = dobVal.value;
                    selectedAge = dobVal.age;
                } else {
                    app.ui.toast('Please provide either age or date of birth', 'error');
                    return false;
                }
            }

            // 7. Gender
            if (gender) {
                const genderVal = app.validators.gender(gender);
                if (!genderVal.valid) {
                    app.ui.toast(genderVal.message, 'error');
                    return false;
                }
            }

            // 8. City
            if (role !== 'hospital') {
                if (!city) {
                    app.ui.toast('City is required', 'error');
                    return false;
                }
            }

            // 9. Governorate
            govVal = app.validators.governorate(gov);
            if (!govVal.valid) {
                app.ui.toast(govVal.message, 'error');
                return false;
            }

            // ════════════════════════════════════════════════════════════════
            // DOCTOR-SPECIFIC VALIDATION & SUBMISSION
            // ════════════════════════════════════════════════════════════════

            if (role === 'doctor') {
                selectEl = document.getElementById('regSpecialization');
                specialization = selectEl?.value ? selectEl.value.trim() : '';
                specialization_code = selectEl?.value ? selectEl.value.trim() : '';
                licenseFile = document.getElementById('regLicenseId')?.files?.[0];
                certificateFiles = document.getElementById('regCertificates')?.files;

                if (!specialization) {
                    app.ui.toast('Specialization is required for doctors', 'error');
                    return false;
                }

                if (!licenseFile) {
                    app.ui.toast('Medical license ID is required', 'error');
                    return false;
                }

                if (!certificateFiles || certificateFiles.length === 0) {
                    app.ui.toast('At least one medical certificate is required', 'error');
                    return false;
                }

                // Validate file sizes and types
                const maxSize = 5 * 1024 * 1024; // 5MB
                const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];

                if (licenseFile.size > maxSize) {
                    app.ui.toast('License file size must be less than 5MB', 'error');
                    return false;
                }

                if (!allowedTypes.includes(licenseFile.type)) {
                    app.ui.toast('License file must be PDF or image (JPG/PNG)', 'error');
                    return false;
                }

                for (let cert of certificateFiles) {
                    if (cert.size > maxSize) {
                        app.ui.toast(`Certificate "${cert.name}" exceeds 5MB limit`, 'error');
                        return false;
                    }
                    if (!allowedTypes.includes(cert.type)) {
                        app.ui.toast(`Certificate "${cert.name}" must be PDF or image`, 'error');
                        return false;
                    }
                }

                // Use FormData for doctor registration (multipart file upload)
                try {
                    const formData = new FormData();
                    formData.append('id', idVal.value);
                    formData.append('name', nameVal.value);
                    formData.append('phone', phoneVal.value);
                    formData.append('email', email || '');
                    formData.append('password', password);
                    formData.append('age', selectedAge);
                    formData.append('dateOfBirth', selectedDOB || '');
                    formData.append('gender', gender || '');
                    formData.append('city', city);
                    formData.append('governorate', govVal.value);
                    // send selected value as both specialization (text) and code
                    formData.append('specialization', specialization);
                    formData.append('specialization_code', specialization);
                    formData.append('licenseId', licenseFile);
                    
                    // Append all certificate files
                    for (let cert of certificateFiles) {
                        formData.append('certificates', cert);
                    }

                    // include role field so server knows this is a doctor
                    formData.append('role', 'doctor');
                    const res = await fetch('/api/register', {
                        method: 'POST',
                        body: formData
                    });

                    if (!res.ok) {
                        const errData = await res.json();
                        throw new Error(errData.msg || 'Doctor registration failed');
                    }

                    const data = await res.json();
                    if (data.verificationStatus === 'approved') {
                        app.ui.toast("✓ Doctor account created and automatically approved. You may login now.", "success");
                    } else {
                        app.ui.toast("✓ Doctor account created! Your account is pending admin verification.", "success");
                    }
                    document.getElementById('registerForm')?.reset();
                    app.auth.updateRegisterUI();
                    
                    setTimeout(() => {
                        app.ui.showLogin();
                        const loginIdField = document.getElementById('loginId');
                        if (loginIdField) {
                            loginIdField.value = phone;
                            loginIdField.focus();
                        }
                    }, 1500);
                } catch (err) {
                    app.ui.toast(err.message || 'Doctor registration failed', 'error');
                }
            } else if (role === 'patient') {
                // ════════════════════════════════════════════════════════════════
                // PATIENT REGISTRATION
                // ════════════════════════════════════════════════════════════════
                try {
                    const body = {
                        id: idVal.value,
                        name: nameVal.value,
                        phone: phoneVal.value,
                        email: email || null,
                        password,
                        age: selectedAge,
                        dateOfBirth: selectedDOB,
                        gender: gender || null,
                        city: city,
                        governorate: govVal.value
                    };
                    const res = await app.api('/api/register', 'POST', body);
                    app.ui.toast("✓ Registration successful! Please login with your credentials.", "success");
                    document.getElementById('registerForm')?.reset();
                    
                    setTimeout(() => {
                        app.ui.showLogin();
                        const loginIdField = document.getElementById('loginId');
                        if (loginIdField) {
                            loginIdField.value = phone;
                            loginIdField.focus();
                        }
                    }, 1000);
                } catch (err) {
                    app.ui.toast(err.message || "Registration failed", "error");
                }
            } else if (role === 'hospital') {
                // ════════════════════════════════════════════════════════════════
                // HOSPITAL REGISTRATION
                // ════════════════════════════════════════════════════════════════
                try {
                    hospitalAddress = document.getElementById('regHospitalAddress')?.value.trim();
                    hospitalDoc = document.getElementById('regHospitalDocument')?.files?.[0];

                    if (!hospitalAddress || !hospitalDoc) {
                        return app.ui.toast('Please fill all hospital fields', 'error');
                    }

                    const formData = new FormData();
                    formData.append('name', nameVal.value);
                    formData.append('password', password); // Added password
                    formData.append('location', hospitalAddress);
                    formData.append('contactPhone', phoneVal.value);
                    formData.append('contactEmail', email || '');
                    formData.append('governorate', govVal.value);
                    formData.append('document', hospitalDoc);

                    const res = await app.apiUpload('/hospital/register', formData);

                    app.ui.toast("✓ Hospital account created and automatically approved. You can login now.", "success");
                    document.getElementById('registerForm')?.reset();
                    app.auth.updateRegisterUI();

                    setTimeout(() => {
                        app.ui.showLogin();
                        const loginRoleField = document.getElementById('loginRole');
                        if (loginRoleField) {
                            loginRoleField.value = 'hospital';
                        }
                        const loginIdField = document.getElementById('loginId');
                        if (loginIdField) {
                            loginIdField.value = nameVal.value; // Name is used for hospital login
                            loginIdField.focus();
                        }
                    }, 1500);
                } catch (err) {
                    app.ui.toast(err.message || 'Hospital registration failed', 'error');
                }
            }
        },

        async login(e) {
            e.preventDefault();
            const loginId  = document.getElementById('loginId').value.trim();
            const password = document.getElementById('loginPassword').value;

            if (!loginId || !password) {
                app.ui.toast('Please enter your login ID and password', 'error');
                return false;
            }

            try {
                // Read the login type from the explicit selector (if it exists)
                // Falls back to detecting numeric-only input = patient/doctor (national ID/phone)
                let loginRole = document.getElementById('loginRole')?.value || 'auto';
                let isHospitalLogin = false;

                if (loginRole === 'hospital') {
                    isHospitalLogin = true;
                } else if (loginRole === 'auto') {
                    // Only route to hospital endpoint if the input is clearly NOT a national ID or phone
                    // (national IDs and phone numbers are digits only; hospital names contain letters)
                    const isNumericOnly = /^\d+$/.test(loginId);
                    isHospitalLogin = !isNumericOnly;
                }

                const apiEndpoint = isHospitalLogin ? '/api/hospital/login' : '/api/login';
                const body = isHospitalLogin ? { name: loginId, password } : { loginId, password };

                const res = await app.api(apiEndpoint, 'POST', body);
                if (res && res.token && res.user) {
                    localStorage.setItem('mr_token', res.token);
                    localStorage.setItem('token', res.token);
                    try {
                        const role = res.user.activeRole || (res.user.roles && res.user.roles[0]) || res.user.role || 'patient';
                        localStorage.setItem('userRole', role);
                    } catch (e) { /* ignore */ }
                    app.user = res.user;
                    
                    // Only fetch full user profile for non-hospital accounts
                    // Hospitals don't have a /api/users/profile entry
                    const isHospital = (res.user.activeRole === 'hospital') ||
                                       (Array.isArray(res.user.roles) && res.user.roles.includes('hospital'));
                    if (!isHospital) {
                        try {
                            const fullProfile = await app.api('/api/users/profile', 'GET');
                            app.user = { ...app.user, ...fullProfile };
                        } catch (e) {
                            // If profile fetch fails, continue with basic user data
                            console.warn('Could not fetch full profile');
                        }
                    }
                    
                    app.ui.toast('Welcome back, ' + (res.user.name || 'User') + '!', 'success');
                    app.ui.showApp();
                } else {
                    app.ui.toast('Login failed: invalid response', 'error');
                }
            } catch (err) {
                const errorMsg = err.message || 'Login failed';
                console.error('Login error details:', err);
                app.ui.toast(errorMsg, 'error');
            }
        },

        // TEMPORARY DEVELOPMENT TEST BUTTON – REMOVE BEFORE PRODUCTION
        // This helper just calls the normal login API using hard‑coded test doctor
        // credentials; it does **not** bypass authentication or alter core logic.
        // NOTE: the login endpoint accepts national ID or phone only, so we use the
        // seeded doctor's ID here rather than an email address.
        async loginTestDoctor() {
            // credentials correspond to the seeded test doctor account.  We prefer
            // the hard‑coded phone since the login endpoint doesn't accept email.
            // This value is kept stable by the server seed so developers can hit the
            // button repeatedly without worrying about random phones generated by
            // earlier bypass scripts.
            const creds = { loginId: '01099999999', password: 'password123' };
            try {
                const res = await app.api('/api/login', 'POST', creds);
                if (res && res.token && res.user) {
                    localStorage.setItem('mr_token', res.token);
                    localStorage.setItem('token', res.token);
                    try {
                        const role = res.user.activeRole || (res.user.roles && res.user.roles[0]) || res.user.role || 'patient';
                        localStorage.setItem('userRole', role);
                    } catch (e) { /* ignore */ }
                    app.user = res.user;
                    try {
                        const fullProfile = await app.api('/api/users/profile', 'GET');
                        app.user = { ...app.user, ...fullProfile };
                    } catch (e) {
                        console.warn('Could not fetch full profile');
                    }
                    app.ui.toast('Logged in as test doctor', 'success');
                    app.ui.showApp();
                } else {
                    app.ui.toast('Test login failed: invalid response', 'error');
                }
            } catch (err) {
                app.ui.toast(err.message || 'Test login error', 'error');
            }
        },

        isTokenExpired(token) {
            if (!token) return true;
            try {
                const parts = token.split('.');
                if (parts.length !== 3) return true;
                const payload = JSON.parse(atob(parts[1]));
                if (!payload.exp) return false; // no exp claim — assume valid
                const now = Math.floor(Date.now() / 1000);
                return payload.exp <= now;
            } catch (err) {
                return true;
            }
        },

        logout() {
            localStorage.removeItem('mr_token');
            localStorage.removeItem('token');
            localStorage.removeItem('userRole');
            if (app.ui.notifInterval) clearInterval(app.ui.notifInterval);
            app.user = null;
            app.ui.showLogin();
        },
    },

    // -----------------------------
    // Specializations Module
    // -----------------------------
    specializations: {},

    // initialize specializations safely (called after DOMContentLoaded)
    // fills the #regSpecialization select if present
    initSpecializations: async function () {
        try {
            const resp = await app.api('/api/specializations', 'GET');
            const specs = Array.isArray(resp) ? resp : (resp && Array.isArray(resp.data) ? resp.data : null);
            const sel = document.getElementById('regSpecialization');
            if (!sel) {
                console.warn('Specialization select not found in DOM');
                return;
            }
            sel.innerHTML = '<option value="">Select specialization...</option>';
            if (!specs) {
                console.error('Invalid specializations response:', resp);
                return;
            }
            specs.forEach(s => {
                const opt = document.createElement('option');
                opt.value = s.code || s.name;
                opt.textContent = s.name + (s.nameAr ? ` (${s.nameAr})` : '');
                sel.appendChild(opt);
            });
        } catch (err) {
            console.error('Could not load specializations:', err);
        }
    },

    ui: {
        toastTimeout: null,
        toast(msg, type="success") {
            const t = document.getElementById('toast');
            if (!t) return;
            
            // Modern Tailwind Toast
            t.textContent = msg;
            t.className = `fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-2xl shadow-2xl backdrop-blur-md transition-all duration-300 font-bold text-sm border flex items-center gap-3 animate-slide-up-fade`;
            
            if (type === 'success') {
                t.classList.add('bg-success/90', 'text-white', 'border-success/20');
                t.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${msg}`;
            } else if (type === 'error') {
                t.classList.add('bg-danger/90', 'text-white', 'border-danger/20');
                t.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${msg}`;
            } else {
                t.classList.add('bg-primary-600/90', 'text-white', 'border-primary-400/20');
                t.innerHTML = `<i class="fa-solid fa-info-circle"></i> ${msg}`;
            }

            clearTimeout(this.toastTimeout);
            this.toastTimeout = setTimeout(() => {
                t.classList.add('opacity-0', 'translate-y-4');
                setTimeout(() => t.className='hidden', 300);
            }, 4000);
        },
        async showCamera() {
            const modal = document.getElementById('cameraModal');
            const video = document.getElementById('cameraVideo');
            modal.classList.remove('hidden');
            try {
                this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                video.srcObject = this.stream;
            } catch (err) {
                app.ui.toast("Camera access denied or not available", "error");
                this.hideCamera();
            }
        },
        toggleNotifs() {
            const dropdown = document.getElementById('notifDropdown');
            if (dropdown) dropdown.classList.toggle('hidden');
            if (!dropdown.classList.contains('hidden')) {
                app.notifications.load();
            }
        },
        hideCamera() {
            const modal = document.getElementById('cameraModal');
            modal.classList.add('hidden');
            if (this.stream) {
                this.stream.getTracks().forEach(track => track.stop());
                this.stream = null;
            }
        },
        toggleSidebar() {
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebarOverlay');
            if (!sidebar) return;

            const isMobile = window.innerWidth < 1024;

            if (isMobile) {
                const isHidden = sidebar.classList.contains('-translate-x-full');
                if (isHidden) {
                    sidebar.classList.remove('-translate-x-full');
                    sidebar.classList.add('translate-x-0');
                    overlay?.classList.remove('hidden');
                    document.body.style.overflow = 'hidden';
                } else {
                    this.closeSidebar();
                }
            } else {
                // Desktop: Toggle collapsed state
                sidebar.classList.toggle('sidebar-collapsed');
                const isCollapsed = sidebar.classList.contains('sidebar-collapsed');
                localStorage.setItem('sidebar_collapsed', isCollapsed);
            }
        },
        closeSidebar() {
            // Desktop (≥1024px): sidebar is always visible — nothing to do
            if (window.innerWidth >= 1024) return;

            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebarOverlay');
            if (!sidebar) return;

            sidebar.classList.add('-translate-x-full');
            sidebar.classList.remove('translate-x-0');
            overlay?.classList.add('hidden');
            document.body.style.overflow = '';
        },
        showLogin() {
            document.getElementById('appContainer')?.classList.add('hidden');
            document.getElementById('authContainer')?.classList.remove('hidden');
            document.getElementById('registerForm')?.classList.add('hidden');
            document.getElementById('loginForm')?.classList.remove('hidden');
        },
        showRegister() {
            document.getElementById('loginForm')?.classList.add('hidden');
            document.getElementById('registerForm')?.classList.remove('hidden');
        },
        showApp() {
            document.getElementById('authContainer')?.classList.add('hidden');
            document.getElementById('appContainer')?.classList.remove('hidden');
            
            const headerName = document.getElementById('headerName');
            if (headerName && app.user && app.user.name) headerName.textContent = app.user.name;
            app.profile.updateDisplay();

            const switcher = document.getElementById('roleSwitcher');
            if (app.user.roles && app.user.roles.length > 1) {
                switcher?.classList.remove('hidden');
                const label = document.getElementById('currentRoleLabel');
                if (label) label.textContent = app.translations[app.lang][`role_${app.user.activeRole}`] || app.user.activeRole;
            } else {
                switcher?.classList.add('hidden');
            }

            // Start Notification Polling
            app.notifications.load();
            this.notifInterval = setInterval(() => app.notifications.load(), 30000);

            // Check doctor verification status
            const userRoles = Array.isArray(app.user.roles) ? app.user.roles : [app.user.roles];
            if (userRoles.includes('doctor') && app.user.verificationStatus === 'pending') {
                // Show pending verification dashboard
                this.showView('doctorPending');
                app.ui.toast('⏳ Your doctor account is pending admin verification. Please check back later.', 'info');
            } else {
                // Initial view based on role
                if (app.user.activeRole === 'patient') {
                    this.showView('dashboard');
                } else if (app.user.activeRole === 'doctor') {
                    this.showView('dashboard');
                } else if (app.user.activeRole === 'hospital') {
                    this.showView('dashboard');
                } else if (app.user.activeRole === 'admin') {
                    this.showView('admin');
                }
            }
            
            app.i18n.apply();
        },

        toggleRoleSwitch() {
            const currentIdx = app.user.roles.indexOf(app.user.activeRole);
            const nextIdx = (currentIdx + 1) % app.user.roles.length;
            app.ui.switchRole(app.user.roles[nextIdx]);
        },

        async switchRole(role) {
            try {
                const res = await app.api('/api/users/profile', 'PUT', { activeRole: role });
                app.user = res;
                app.ui.toast(`${app.translations[app.lang].switch_role || 'Switched to'} ${app.translations[app.lang][`role_${role}`] || role}`, "info");
                app.ui.showApp();
            } catch (err) {}
        },

        updateNav(active) {
            const nav = document.getElementById('navMenu');
            if (!nav) return;
            let navHtml = '';
            
            const navItems = {
                hospital: [
                    { id: 'dashboard', icon: 'fa-chart-line', label: 'nav_dashboard' },
                    { id: 'manage-doctors', icon: 'fa-user-doctor', label: 'nav_doctor_management' },
                    { id: 'messages', icon: 'fa-comments', label: 'nav_messages' },
                    { id: 'profile', icon: 'fa-hospital', label: 'nav_hospital_profile' },
                    { id: 'settings', icon: 'fa-cog', label: 'nav_settings' }
                ],
                doctor: [
                    { id: 'dashboard', icon: 'fa-house', label: 'nav_dashboard' },
                    { id: 'doctors', icon: 'fa-user-doctor', label: 'nav_patients' },
                    { id: 'appointments', icon: 'fa-calendar-check', label: 'nav_appointments' },
                    { id: 'messages', icon: 'fa-comments', label: 'nav_messages' },
                    { id: 'profile', icon: 'fa-user-md', label: 'my_profile' },
                    { id: 'settings', icon: 'fa-cog', label: 'nav_settings' }
                ],
                patient: [
                    { id: 'dashboard', icon: 'fa-house', label: 'nav_dashboard' },
                    { id: 'hospitals', icon: 'fa-hospital', label: 'nav_hospital' },
                    { id: 'doctors', icon: 'fa-user-doctor', label: 'nav_doctors_patient' },
                    { id: 'pharmacy', icon: 'fa-capsules', label: 'nav_pharmacy' },
                    { id: 'messages', icon: 'fa-comments', label: 'nav_messages' },
                    { id: 'profile', icon: 'fa-user-gear', label: 'my_profile' },
                    { id: 'settings', icon: 'fa-cog', label: 'nav_settings' }
                ],
                admin: [
                    { id: 'admin', icon: 'fa-shield-halved', label: 'Admin Panel' }
                ]
            };

            const items = navItems[app.user.activeRole] || navItems.patient;
            
            navHtml = items.map(item => `
                <a href="#" 
                   class="nav-item flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-semibold group ${active === item.id ? 'bg-primary-600 text-white shadow-lg shadow-primary-200' : 'text-surface-500 hover:bg-primary-50 hover:text-primary-600'}" 
                   onclick="app.ui.showView('${item.id}'); event.preventDefault();">
                    <i class="fa-solid ${item.icon} text-lg w-6 flex justify-center group-hover:scale-110 transition-transform"></i>
                    <span data-i18n="${item.label}">${app.translations[app.lang][item.label] || item.label}</span>
                </a>
            `).join('');

            nav.innerHTML = navHtml;
            app.i18n.apply();
        },

        showView(view) {
            // guard against unauthorized access - if user is not set redirect to
            // login page. this also prevents errors when other parts of the UI try
            // to switch views before authentication.
            if (!app.user) {
                app.auth.logout();
                return;
            }

            // prevent pending doctors from navigating away from the waiting screen
            const userRoles = Array.isArray(app.user.roles) ? app.user.roles : [app.user.roles];
            if (userRoles.includes('doctor') && app.user.verificationStatus !== 'approved') {
                if (view !== 'doctorPending') {
                    // the guard will re‑enter showView and stop recursion via return
                    this.showView('doctorPending');
                }
                return;
            }

            // Auto-close sidebar on mobile after navigation
            if (window.innerWidth < 1024) {
                this.closeSidebar();
            }

            app.currentView = view;  // Track the current view
            document.querySelectorAll('.dashboard-content').forEach(c => c.classList.add('hidden'));
            const mainView = document.getElementById('mainView');
            const pharmacySearchSection = document.getElementById('pharmacySearchSection');
            const doctorSearch = document.getElementById('doctorSearch');
            const patientDoctorSelect = document.getElementById('patientDoctorSelect');

            if (mainView) mainView.classList.remove('hidden');
            if (pharmacySearchSection) pharmacySearchSection.classList.add('hidden');
            if (doctorSearch) doctorSearch.classList.add('hidden');
            if (patientDoctorSelect) patientDoctorSelect.classList.add('hidden');

            if (view === 'pharmacy') {
                if (pharmacySearchSection) pharmacySearchSection.classList.remove('hidden');
                if (mainView) mainView.classList.add('hidden');
                app.pharmacy.renderSearch().then(() => {
                    if (window.initPharmacyMap) window.initPharmacyMap();
                });
            } else {
                if (view === 'dashboard') {
                    if (app.user.activeRole === 'patient') {
                        app.ui.renderPatientDashboard();
                        // Hide header search on dashboard
                        if (patientDoctorSelect) patientDoctorSelect.classList.add('hidden');
                    } else if (app.user.activeRole === 'doctor') {
                        app.ui.renderDoctorDashboard();
                        // Hide header search on dashboard
                        if (doctorSearch) doctorSearch.classList.add('hidden');
                    } else if (app.user.activeRole === 'hospital') {
                        app.ui.renderHospitalDashboard();
                    } else if (app.user.activeRole === 'admin') {
                        app.ui.renderAdminPanel();
                    }
                } else if (view === 'manage-doctors') {
                    app.ui.renderHospitalDoctorManagement();
                } else if (view === 'profile') {
                    if (app.user.activeRole === 'hospital') {
                        app.ui.renderHospitalProfile();
                    } else {
                        app.ui.renderProfile();
                    }
                } else if (view === 'settings') {
                    if (app.user.activeRole === 'hospital') {
                        app.ui.renderHospitalSettings();
                    } else {
                        app.ui.renderSettings();
                    }
                } else if (view === 'messages') {
                    app.messaging.renderView();
                } else if (view === 'appointments') {
                    app.ui.renderAppointments();
                } else if (view === 'hospitals') {
                    app.ui.renderHospitalsView();
                } else if (view === 'doctors') {
                    app.ui.renderDoctorsView();
                } else if (view === 'settings') {
                    app.ui.renderSettings();
                } else if (view === 'admin') {
                    app.ui.renderAdminPanel();
                } else if (view === 'doctorPending') {
                    app.ui.renderDoctorPendingView();
                }
            }
            this.updateNav(view);
        },

        renderDoctorPendingView() {
            const mainView = document.getElementById('mainView');
            if (!mainView) return;

            mainView.innerHTML = `
                <div class="px-4 md:px-8 py-12 flex items-center justify-center animate-fade-in min-h-[80vh]">
                    <div class="glass-card p-10 max-w-xl w-full border-t-8 border-t-warning space-y-8 text-center shadow-2xl shadow-warning/5">
                        <div class="w-24 h-24 bg-warning/10 rounded-3xl flex items-center justify-center text-warning text-5xl mx-auto shadow-inner">
                            <i class="fa-solid fa-hourglass-half animate-pulse"></i>
                        </div>
                        
                        <div class="space-y-3">
                            <h2 class="text-3xl font-black text-surface-900 tracking-tight">Credentials Verification</h2>
                            <p class="text-surface-500 font-medium leading-relaxed">Our administrative medical board is currently reviewing your professional certifications and practice license.</p>
                        </div>

                        <div class="bg-surface-50 p-6 rounded-3xl space-y-4 text-left border border-surface-100">
                            <div class="flex gap-4 items-start">
                                <div class="w-6 h-6 rounded-full bg-success text-white flex items-center justify-center mt-1 shrink-0">
                                    <i class="fa-solid fa-check text-[10px]"></i>
                                </div>
                                <div>
                                    <p class="text-xs font-black text-surface-900">Application Received</p>
                                    <p class="text-[10px] text-surface-400 font-bold uppercase tracking-widest mt-0.5">Step 1 Complete</p>
                                </div>
                            </div>
                            <div class="flex gap-4 items-start opacity-50">
                                <div class="w-6 h-6 rounded-full bg-warning text-white flex items-center justify-center mt-1 shrink-0">
                                    <i class="fa-solid fa-clock text-[10px]"></i>
                                </div>
                                <div>
                                    <p class="text-xs font-black text-surface-900">Document Validation</p>
                                    <p class="text-[10px] text-surface-400 font-bold uppercase tracking-widest mt-0.5 whitespace-nowrap">In Progress (24-48 hours)</p>
                                </div>
                            </div>
                            <div class="flex gap-4 items-start opacity-30">
                                <div class="w-6 h-6 rounded-full bg-surface-200 text-white flex items-center justify-center mt-1 shrink-0">
                                    <i class="fa-solid fa-shield-halved text-[10px]"></i>
                                </div>
                                <div>
                                    <p class="text-xs font-black text-surface-900">Professional Approval</p>
                                    <p class="text-[10px] text-surface-400 font-bold uppercase tracking-widest mt-0.5">Awaiting Review</p>
                                </div>
                            </div>
                        </div>

                        <button class="w-full py-4 bg-surface-900 text-white rounded-2xl font-black text-sm shadow-xl hover:bg-black transition-all active:scale-95 flex items-center justify-center gap-3" onclick="app.auth.logout()">
                            <i class="fa-solid fa-right-from-bracket"></i>
                            <span>Sign Out & Return Home</span>
                        </button>
                    </div>
                </div>
            `;
        },


        renderMessages(data) {
            this.showView('messages');
            if (data && data.partnerId) {
                app.messaging.openConversation(data.partnerId, data.partnerName, data.partnerRole || 'user');
            } else {
                app.messaging.renderView();
            }
        },


        async renderPatientDashboard() {
            const p = app.user;
            const html = `
                <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 class="text-3xl font-black text-surface-900 tracking-tight" data-i18n="nav_dashboard">Overview</h1>
                            <p class="text-surface-500 font-medium">Welcome back, ${p.name}. Here's what's happening today.</p>
                        </div>
                        <div class="flex items-center gap-3">
                            <button class="flex items-center gap-2 px-5 py-2.5 bg-white border border-surface-200 rounded-xl font-bold text-surface-700 hover:bg-surface-50 transition-all shadow-sm" onclick="app.ui.showView('appointments')">
                                <i class="fa-solid fa-calendar text-primary-600"></i>
                                <span>My Schedule</span>
                            </button>
                            <button class="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-200" onclick="app.ui.showAptBooking()">
                                <i class="fa-solid fa-plus font-black"></i>
                                <span data-i18n="book_apt">Book Appointment</span>
                            </button>
                        </div>
                    </div>
                    
                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div class="lg:col-span-1 glass-card p-6 border-b-4 border-b-success space-y-4 shadow-xl shadow-success/5">
                            <div class="w-12 h-12 bg-success/10 rounded-2xl flex items-center justify-center">
                                <i class="fa-solid fa-shield-heart text-2xl text-success"></i>
                            </div>
                            <div>
                                <h3 class="text-lg font-extrabold text-surface-900" data-i18n="patient_status">Medical Status</h3>
                                <div class="flex items-center gap-2 mt-2">
                                    <span class="w-2.5 h-2.5 bg-success rounded-full animate-pulse shadow-success/50"></span>
                                    <span class="text-sm font-bold text-success capitalize">${app.translations[app.lang].status_active_verified || 'Active & Verified'}</span>
                                </div>
                                <p class="text-xs text-surface-500 font-medium mt-3 leading-relaxed">
                                    ${app.translations[app.lang].records_synced_msg || 'Your medical records are synchronized and up to date.'}
                                </p>
                            </div>
                        </div>
                        
                        <div class="lg:col-span-2 glass-card p-6 space-y-6 shadow-xl shadow-surface-900/5">
                            <div class="flex items-center justify-between">
                                <h3 class="text-lg font-extrabold text-surface-900 flex items-center gap-2">
                                    <i class="fa-solid fa-cloud-arrow-up text-primary-600"></i>
                                    <span data-i18n="prescriptions_upload">Quick Record Upload</span>
                                </h3>
                                <span class="text-[10px] font-black uppercase tracking-widest text-surface-400">PDF, JPG, PNG up to 5MB</span>
                            </div>
                            
                            <div class="flex flex-col md:flex-row gap-4">
                                <div class="flex-1 relative group">
                                    <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-transform group-focus-within:scale-110">
                                        <i class="fa-solid fa-file-invoice text-surface-400 group-focus-within:text-primary-500"></i>
                                    </div>
                                    <input type="file" id="patientFileRx" accept="image/*,.pdf" 
                                           class="w-full pl-12 pr-4 py-3 bg-surface-50 border-2 border-dashed border-surface-200 rounded-2xl focus:ring-0 focus:border-primary-500 outline-none transition-all text-sm font-medium file:hidden cursor-pointer">
                                    <label for="patientFileRx" class="absolute inset-0 flex items-center justify-center cursor-pointer pointer-events-none group-focus-within:hidden">
                                        <span class="text-surface-400 text-sm font-semibold">${app.translations[app.lang].medical_file_label || 'Click to choose or drop file'}</span>
                                    </label>
                                </div>
                                
                                <button class="w-full md:w-14 h-12 md:h-full bg-surface-100 hover:bg-surface-200 text-surface-700 rounded-2xl transition-all flex items-center justify-center group" onclick="app.ui.showCamera()">
                                    <i class="fa-solid fa-camera text-xl group-hover:scale-110 transition-transform"></i>
                                </button>
                                
                                <button class="w-full md:w-auto px-8 py-3 bg-surface-900 text-white rounded-2xl font-black text-sm hover:surface-800 transition-all shadow-lg active:scale-95" onclick="app.patient.uploadPrescription()">
                                    <span data-i18n="upload_sync_btn">${app.translations[app.lang].upload_sync_btn || 'Sync Now'}</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="space-y-6">
                        <div class="flex items-center justify-between">
                            <h2 class="text-xl font-black text-surface-900 flex items-center gap-3" data-i18n="my_prescriptions">
                                <div class="w-1.5 h-6 bg-primary-600 rounded-full"></div>
                                Recent Medical Records
                            </h2>
                            <button class="text-sm font-bold text-primary-600 hover:underline">View All</button>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6" id="patientPrescriptionsList">
                            <!-- Records injected here -->
                        </div>
                    </div>
                </div>
            `;
            const mainView = document.getElementById('mainView');
            if (mainView) mainView.innerHTML = html;
            app.patient.loadPrescriptions();
            app.i18n.apply();
        },

        renderProfile() {
            const p = app.user;
            if (!p) return;
            const isDoc = p && p.roles && p.roles.includes('doctor');
            const html = `
                <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-5xl mx-auto">
                    <!-- Premium Profile Header -->
                    <div class="glass-card p-8 border-t-8 border-t-primary-600 flex flex-col md:flex-row items-center gap-8 shadow-2xl shadow-primary-900/5">
                        <div class="relative group cursor-pointer" onclick="app.profile.triggerUpload()">
                            <div class="w-32 h-32 rounded-3xl overflow-hidden ring-4 ring-white shadow-2xl border-2 border-primary-50">
                                <div id="heroAvatar" class="w-full h-full bg-primary-600 flex items-center justify-center text-white text-4xl font-black">
                                    ${p.profilePic ? `<img src="${p.profilePic}" class="w-full h-full object-cover">` : p.name.charAt(0)}
                                </div>
                            </div>
                            <div class="absolute -bottom-2 -right-2 w-10 h-10 bg-white rounded-xl shadow-lg flex items-center justify-center text-primary-600 border border-primary-50 group-hover:scale-110 transition-transform">
                                <i class="fa-solid fa-camera text-sm"></i>
                            </div>
                        </div>
                        
                        <div class="flex-1 text-center md:text-left space-y-4">
                            <div>
                                <h1 class="text-3xl font-black text-surface-900 tracking-tight">${p.name}</h1>
                                <p class="text-surface-500 font-bold uppercase tracking-widest text-[10px] mt-1">Medical Identity Account</p>
                            </div>
                            
                            <div class="flex flex-wrap justify-center md:justify-start gap-3">
                                <span class="px-4 py-1.5 bg-success/10 text-success rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                                    <i class="fa-solid fa-circle-check"></i>
                                    ${p.isVerified ? 'Verified' : 'Pending Verification'}
                                </span>
                                <span class="px-4 py-1.5 bg-primary-50 text-primary-600 rounded-full text-[10px] font-black uppercase tracking-widest">
                                    ${isDoc ? 'Healthcare Professional' : 'Patient Account'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <!-- Account Settings -->
                        <div class="glass-card p-8 space-y-6">
                            <div class="flex items-center gap-3">
                                <i class="fa-solid fa-gears text-primary-600"></i>
                                <h2 class="text-xl font-black text-surface-900">General Settings</h2>
                            </div>
                            
                            <div class="space-y-4">
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Legal Name</label>
                                    <input type="text" id="profName" value="${p.name}" class="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none font-bold text-surface-900">
                                </div>
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1" data-i18n="phone">Phone Contact</label>
                                    <input type="text" id="profPhone" value="${p.phone}" class="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none font-bold text-surface-900">
                                </div>
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1" data-i18n="email">Email Address</label>
                                    <input type="email" id="profEmail" value="${p.email || ''}" class="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none font-bold text-surface-900">
                                </div>
                                <div class="grid grid-cols-2 gap-4">
                                    <div class="space-y-1.5">
                                        <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Residing City</label>
                                        <input type="text" id="profCity" value="${p.city || ''}" class="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none font-bold text-surface-900">
                                    </div>
                                    <div class="space-y-1.5 opacity-60">
                                        <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Governorate</label>
                                        <input type="text" value="${p.governorate}" disabled class="w-full px-4 py-3 bg-surface-200 border border-surface-200 rounded-2xl cursor-not-allowed font-bold">
                                    </div>
                                </div>
                            </div>
                            
                            <button class="w-full py-4 bg-primary-600 text-white rounded-2xl font-black text-sm shadow-xl shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95" onclick="app.profile.saveGeneralSettings()">
                                Save Secure Changes
                            </button>
                        </div>

                        <!-- Role Specific Panel -->
                        ${isDoc ? `
                        <div class="glass-card p-8 space-y-6">
                            <div class="flex items-center gap-3">
                                <i class="fa-solid fa-stethoscope text-primary-600"></i>
                                <h2 class="text-xl font-black text-surface-900">Professional Profile</h2>
                            </div>
                            
                            <div class="space-y-4">
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Clinical Specialization</label>
                                    <input type="text" id="profSpecialization" value="${p.specialization || ''}" class="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none font-bold text-surface-900">
                                </div>
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Clinic Operations Address</label>
                                    <input type="text" id="profClinic" value="${p.clinicAddress || ''}" class="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none font-bold text-surface-900">
                                </div>
                                
                                <div class="pt-4 space-y-4">
                                    <div class="p-4 bg-primary-50 rounded-2xl border border-primary-100 flex items-center justify-between">
                                        <div class="space-y-0.5">
                                            <p class="text-xs font-black text-primary-700">Digital Credentials</p>
                                            <p class="text-[10px] font-bold text-primary-600 uppercase tracking-tighter">Sync License & Certificates</p>
                                        </div>
                                        <input type="file" id="doctorCvFile" accept="image/*,.pdf" class="hidden" onchange="app.profile.uploadProfessionalDocs()">
                                        <button onclick="document.getElementById('doctorCvFile').click()" class="px-4 py-2 bg-white text-primary-600 text-[10px] font-black rounded-xl shadow-sm hover:shadow-md transition-all">
                                            UPLOAD NEW
                                        </button>
                                    </div>
                                </div>
                            </div>
                            
                            <button class="w-full py-4 bg-surface-900 text-white rounded-2xl font-black text-sm shadow-xl hover:bg-black transition-all active:scale-95" onclick="app.profile.saveDocSettings()">
                                Update Professional Info
                            </button>
                        </div>
                        ` : `
                        <div class="glass-card p-8 flex flex-col items-center justify-center text-center space-y-6">
                            <div class="w-16 h-16 bg-surface-50 rounded-full flex items-center justify-center text-surface-300">
                                <i class="fa-solid fa-user-md text-3xl"></i>
                            </div>
                            <div class="space-y-2">
                                <h2 class="text-xl font-black text-surface-900">Professional Access</h2>
                                <p class="text-sm text-surface-500 font-medium">Are you a healthcare professional? Apply to join our network of experts.</p>
                            </div>
                            <button class="w-full py-4 bg-surface-50 hover:bg-primary-600 hover:text-white text-primary-600 rounded-2xl font-black text-xs transition-all border border-primary-100/50" onclick="app.ui.showDoctorApply()">
                                Join Medical Community
                            </button>
                        </div>
                        `}
                    </div>
                </div>
            `;
            const mainView = document.getElementById('mainView');
            if (mainView) mainView.innerHTML = html;
            app.i18n.apply();
        },

        showDoctorApply() {
            const html = `
                <div class="card" style="max-width:500px; margin: 40px auto;">
                    <div class="card-header"><h2 data-i18n="apply_doctor">Apply as Doctor</h2></div>
                    <div class="form-group">
                        <label data-i18n="license_label">Upload License/Cert (PDF/Image)</label>
                        <input type="file" id="doctorLicenseFile" accept="image/*,.pdf">
                    </div>
                    <button class="btn primary-btn full-width" onclick="app.patient.applyForDoctor()">Submit Application</button>
                    <button class="btn text-btn full-width mt-2" onclick="app.ui.renderPatientDashboard()">Cancel</button>
                </div>
            `;
            const mainView = document.getElementById('mainView');
            if (mainView) mainView.innerHTML = html;
            app.i18n.apply();
        },

        async renderAppointments() {
            try {
                const isDoc = app.user.activeRole === 'doctor';
                let apts = [];
                if (app.user.activeRole === 'patient') {
                    const [clinicalApts, externalApts] = await Promise.all([
                        app.api('/api/clinical/appointments').catch(() => []),
                        app.api('/api/external/appointments').catch(() => [])
                    ]);
                    apts = [...clinicalApts, ...externalApts].sort((a,b) => new Date(a.date+'T'+a.time) - new Date(b.date+'T'+b.time));
                } else if (app.user.activeRole === 'doctor') {
                    apts = await app.api('/api/external/appointments');
                } else {
                    apts = await app.api('/api/clinical/appointments');
                }

                const html = `
                    <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                                <h1 class="text-3xl font-black text-surface-900 tracking-tight flex items-center gap-3">
                                    <i class="fa-solid fa-calendar-check text-primary-600"></i>
                                    <span data-i18n="nav_appointments">Appointments</span>
                                </h1>
                                <p class="text-surface-500 font-medium">Manage your schedule and upcoming consultations.</p>
                            </div>
                            ${!isDoc ? `
                            <button class="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-2xl font-black hover:bg-primary-700 transition-all shadow-lg shadow-primary-200" onclick="app.ui.showAptBooking()">
                                <i class="fa-solid fa-plus"></i>
                                <span data-i18n="book_apt">${app.translations[app.lang].book_apt}</span>
                            </button>
                            ` : ''}
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            ${apts.length ? apts.map(a => {
                                let partnerName = 'User';
                                if (isDoc || app.user.activeRole === 'hospital') {
                                    partnerName = a.Patient ? a.Patient.name : (a.patientId?.name || 'Patient');
                                } else {
                                    partnerName = a.doctorId ? `Dr. ${a.doctorId.name || 'Doctor'}` : (a.HospitalDoctor ? `Dr. ${a.HospitalDoctor.name}` : 'Doctor');
                                }
                                const dte = new Date(a.date).toLocaleDateString(app.lang==='ar'?'ar-EG':'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
                                const isExternal = !!a.doctorId;

                                return `
                                    <div class="glass-card p-6 flex flex-col justify-between group hover:border-primary-200 transition-all shadow-xl shadow-surface-900/5 cursor-pointer">
                                        <div class="space-y-4">
                                            <div class="flex items-start justify-between">
                                                <div class="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center text-primary-600 group-hover:bg-primary-600 group-hover:text-white transition-all">
                                                    <i class="fa-solid ${isDoc ? 'fa-user' : 'fa-user-doctor'} text-xl"></i>
                                                </div>
                                                <span class="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${a.status === 'pending' ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}">
                                                    ${a.status}
                                                </span>
                                            </div>
                                            <div>
                                                <h3 class="text-lg font-extrabold text-surface-900">${partnerName}</h3>
                                                <p class="text-xs font-bold text-surface-400 mt-1 uppercase tracking-wider">${isExternal ? 'Extended Care' : 'Hospital Visit'}</p>
                                            </div>
                                            <div class="space-y-2 mt-4">
                                                <div class="flex items-center gap-3 text-surface-600 font-semibold text-sm">
                                                    <i class="fa-solid fa-calendar-day w-5 text-primary-500"></i>
                                                    <span>${dte}</span>
                                                </div>
                                                <div class="flex items-center gap-3 text-surface-600 font-semibold text-sm">
                                                    <i class="fa-solid fa-clock w-5 text-primary-500"></i>
                                                    <span>${a.time}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="mt-6 pt-6 border-t border-surface-100 flex items-center justify-between">
                                            <button class="text-sm font-black text-primary-600 hover:text-primary-700 transition-colors" onclick="app.ui.renderMessages({ partnerId: '${isExternal ? 'u'+(a.doctorId?.id || a.doctorId) : 'h'+a.hospitalId}', partnerName: '${partnerName.replace(/'/g, "\\'")}' })">
                                                Send Message
                                            </button>
                                            ${app.user.activeRole === 'patient' && a.status === 'pending' ? `
                                            <button class="w-8 h-8 rounded-lg bg-danger/10 text-danger hover:bg-danger hover:text-white transition-all flex items-center justify-center" onclick="app.patient.deleteAppointment('${a.id}', ${isExternal})" title="Cancel">
                                                <i class="fa-solid fa-trash-can text-xs"></i>
                                            </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                `;
                            }).join('') : `
                                <div class="col-span-full py-20 text-center space-y-4">
                                    <div class="w-20 h-20 bg-surface-50 rounded-full flex items-center justify-center mx-auto text-surface-300">
                                        <i class="fa-solid fa-calendar-xmark text-4xl"></i>
                                    </div>
                                    <p class="text-surface-500 font-bold" data-i18n="no_apt">No appointments scheduled yet.</p>
                                </div>
                            `}
                        </div>
                    </div>
                `;
                const mainView = document.getElementById('mainView');
                if (mainView) mainView.innerHTML = html;
                app.i18n.apply();
            } catch (err) {}
        },

        async renderHospitalsView() {
            try {
                const gov = app.user?.governorate || '';
                const hospitals = await app.api(`/api/hospital?governorate=${encodeURIComponent(gov)}`);
                const html = `
                    <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                                <h1 class="text-3xl font-black text-surface-900 tracking-tight flex items-center gap-3">
                                    <i class="fa-solid fa-hospital text-primary-600"></i>
                                    <span>Hospitals Directory</span>
                                </h1>
                                <p class="text-surface-500 font-medium">Find state-of-the-art medical centers in ${gov}.</p>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            ${hospitals.length ? hospitals.map(h => `
                                <div class="glass-card p-6 border-l-4 border-l-primary-600 space-y-6 hover:border-primary-400 transition-all shadow-xl shadow-surface-900/5 group">
                                    <div class="flex items-center gap-4">
                                        <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-600 to-primary-700 flex items-center justify-center text-white text-2xl shadow-lg shadow-primary-200 group-hover:scale-110 transition-transform">
                                            <i class="fa-solid fa-hospital-user"></i>
                                        </div>
                                        <div>
                                            <h3 class="text-lg font-extrabold text-surface-900">${h.name}</h3>
                                            <p class="text-xs font-bold text-primary-600 uppercase tracking-widest">Medical Center</p>
                                        </div>
                                    </div>
                                    
                                    <div class="space-y-2">
                                        <div class="flex items-center gap-3 text-surface-600 text-sm font-semibold">
                                            <i class="fa-solid fa-location-dot w-5 text-primary-500"></i>
                                            <span>${h.location}${h.governorate ? `, ${h.governorate}` : ''}</span>
                                        </div>
                                        <div class="flex items-center gap-3 text-surface-600 text-sm font-semibold">
                                            <i class="fa-solid fa-phone w-5 text-primary-500"></i>
                                            <span>${h.contactPhone || 'Contact Unavailable'}</span>
                                        </div>
                                    </div>

                                    <button class="w-full py-3 bg-surface-50 hover:bg-primary-600 hover:text-white text-primary-600 rounded-xl font-black text-xs transition-all border border-primary-100/50 active:scale-95 shadow-sm" onclick="app.ui.renderHospitalDetails('${h.id}')">
                                        Explore Profile & Staff
                                    </button>
                                </div>
                            `).join('') : `
                                <div class="col-span-full py-20 text-center space-y-4">
                                    <div class="w-20 h-20 bg-surface-50 rounded-full flex items-center justify-center mx-auto text-surface-300">
                                        <i class="fa-solid fa-hospital-user text-4xl"></i>
                                    </div>
                                    <p class="text-surface-500 font-bold">No approved hospitals listed in your region yet.</p>
                                </div>
                            `}
                        </div>
                    </div>
                `;
                const mainView = document.getElementById('mainView');
                if (mainView) mainView.innerHTML = html;
                app.i18n.apply();
            } catch (err) {
                console.error("Failed to render hospitals", err);
            }
        },

        async renderHospitalDetails(hospitalId) {
            try {
                const hospital = await app.api(`/api/hospital/${hospitalId}`);
                const doctors = await app.api(`/api/hospital/${hospitalId}/doctors`);
                
                const html = `
                    <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                        <button class="flex items-center gap-2 text-surface-500 font-bold hover:text-primary-600 transition-colors" onclick="app.ui.renderHospitalsView()">
                            <i class="fa-solid fa-arrow-left"></i>
                            <span>Back to Directory</span>
                        </button>

                        <div class="glass-card p-8 border-t-4 border-t-primary-600 space-y-8">
                            <div class="flex flex-col md:flex-row md:items-center gap-8">
                                <div class="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary-600 to-primary-700 flex items-center justify-center text-white text-4xl shadow-xl shadow-primary-200">
                                    <i class="fa-solid fa-hospital"></i>
                                </div>
                                <div class="flex-1 space-y-2">
                                    <h1 class="text-3xl font-black text-surface-900 tracking-tight">${hospital.name}</h1>
                                    <p class="text-surface-500 font-semibold flex items-center gap-2">
                                        <i class="fa-solid fa-location-dot text-primary-500"></i>
                                        ${hospital.location}${hospital.governorate ? `, ${hospital.governorate}` : ''}
                                    </p>
                                </div>
                                <div class="flex flex-wrap gap-3">
                                    <div class="px-4 py-2 bg-surface-50 rounded-xl border border-surface-100 text-xs font-black text-surface-600 flex items-center gap-2">
                                        <i class="fa-solid fa-phone text-primary-500"></i>
                                        ${hospital.contactPhone || 'N/A'}
                                    </div>
                                    <div class="px-4 py-2 bg-surface-50 rounded-xl border border-surface-100 text-xs font-black text-surface-600 flex items-center gap-2">
                                        <i class="fa-solid fa-envelope text-primary-500"></i>
                                        ${hospital.contactEmail || 'N/A'}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="space-y-6">
                            <h2 class="text-2xl font-black text-surface-900 flex items-center gap-3">
                                <i class="fa-solid fa-user-doctor text-primary-600"></i>
                                <span data-i18n="available_doctors">Consultant Staff</span>
                            </h2>
                            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                ${doctors.length ? doctors.map(d => `
                                    <div class="glass-card p-6 flex flex-col justify-between space-y-6 group hover:border-primary-200 transition-all">
                                        <div class="space-y-4">
                                            <div class="flex items-start justify-between">
                                                <div class="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center text-primary-600 text-xl font-bold group-hover:bg-primary-600 group-hover:text-white transition-all shadow-sm">
                                                    ${d.name.charAt(0)}
                                                </div>
                                                <span class="px-3 py-1 bg-success/10 text-success rounded-full text-[10px] font-black uppercase tracking-widest">Available Today</span>
                                            </div>
                                            <div>
                                                <h3 class="text-lg font-extrabold text-surface-900 capitalize">${d.name}</h3>
                                                <p class="text-xs font-black text-primary-600 uppercase tracking-widest mt-1">${d.specialization}</p>
                                            </div>
                                            <div class="bg-surface-50/50 p-4 rounded-2xl space-y-2 border border-surface-100">
                                                <p class="text-[10px] font-black text-surface-400 uppercase tracking-widest">Clinical Hours</p>
                                                ${Array.isArray(d.schedule) && d.schedule.length ? d.schedule.map(s => `
                                                    <div class="flex items-center justify-between text-xs font-bold text-surface-600">
                                                        <span>${s.day}</span>
                                                        <span class="text-primary-600">${Array.isArray(s.slots) ? s.slots.join(', ') : s.slots}</span>
                                                    </div>
                                                `).join('') : '<p class="text-xs font-bold text-surface-400 italic">No schedule posted</p>'}
                                            </div>
                                        </div>
                                        <button class="w-full py-3.5 bg-primary-600 text-white rounded-2xl font-black text-sm shadow-lg shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95" onclick="app.ui.showAptBooking({ hDocId: '${d.id}', hDocName: '${d.name}', hId: '${hospitalId}', hName: '${hospital.name.replace(/'/g, "\\'")}' })" data-i18n="book_apt">
                                            Schedule Consultation
                                        </button>
                                    </div>
                                `).join('') : `
                                    <div class="col-span-full py-12 text-center text-surface-400 font-bold border-2 border-dashed border-surface-100 rounded-3xl">
                                        No doctors currently listed for this hospital.
                                    </div>
                                `}
                            </div>
                        </div>
                        
                        <div class="pt-8 border-t border-surface-100 flex justify-center">
                            <button class="px-8 py-4 bg-surface-900 text-white rounded-2xl font-black text-sm shadow-2xl hover:bg-black transition-all active:scale-95 flex items-center gap-3" onclick="app.ui.renderMessages({ partnerId: 'h${hospitalId}', partnerName: '${hospital.name.replace(/'/g, "\\'")}' })">
                                <i class="fa-solid fa-comments"></i>
                                <span data-i18n="message_hospital">Secure Clinical Support</span>
                            </button>
                        </div>
                    </div>
                `;
                const mainView = document.getElementById('mainView');
                if (mainView) mainView.innerHTML = html;
                app.i18n.apply();
            } catch (err) {
                console.error("Failed to render hospital details", err);
                app.ui.toast("Failed to load hospital details", "error");
            }
        },

        renderDoctorsView() {
            const roles = app.user ? (Array.isArray(app.user.roles) ? app.user.roles : JSON.parse(app.user.roles || '[]')) : [];
            const isDoc = roles.includes('doctor');
            
            let searchHtml = '';
            if (isDoc) {
                searchHtml = `
                    <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-4xl mx-auto">
                        <div class="space-y-2">
                            <h1 class="text-3xl font-black text-surface-900 tracking-tight">Clinical Repository</h1>
                            <p class="text-surface-500 font-medium">Search the medical database by Patient ID.</p>
                        </div>

                        <div class="glass-card p-8 border-t-4 border-t-primary-600 space-y-6 shadow-2xl shadow-primary-900/5">
                            <div class="space-y-2">
                                <label class="text-xs font-black text-surface-400 uppercase tracking-widest">National Registry ID (14 Digits)</label>
                                <div class="flex flex-col md:flex-row gap-4">
                                    <div class="relative flex-1">
                                        <i class="fa-solid fa-id-card absolute left-4 top-1/2 -translate-y-1/2 text-surface-300"></i>
                                        <input type="text" id="patientSearchInputInside" maxlength="14" placeholder="Enter 14-digit ID..." class="w-full pl-12 pr-4 py-4 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none font-bold text-surface-900 text-lg tracking-wider">
                                    </div>
                                    <button class="px-8 py-4 bg-primary-600 text-white rounded-2xl font-black shadow-lg shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95 flex items-center justify-center gap-3" onclick="app.doctor.searchPatient(document.getElementById('patientSearchInputInside').value)">
                                        <i class="fa-solid fa-magnifying-glass"></i>
                                        <span>Retrieve Case</span>
                                    </button>
                                </div>
                            </div>
                            <div id="patientSearchResult" class="animate-fade-in"></div>
                        </div>
                    </div>
                `;
            } else {
                searchHtml = `
                    <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div class="space-y-2">
                                <h1 class="text-3xl font-black text-surface-900 tracking-tight">Specialist Network</h1>
                                <p class="text-surface-500 font-medium">Connect with top-tier private healthcare professionals.</p>
                            </div>
                            <div class="relative w-full md:w-96 group">
                                <i class="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary-600 transition-colors"></i>
                                <input type="text" id="doctorSearchInputInside" placeholder="Specialization, name..." class="w-full pl-12 pr-4 py-3 bg-white border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all outline-none font-bold text-sm">
                            </div>
                        </div>
                        <div id="doctorSearchResult" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>
                    </div>
                `;
            }

            const mainView = document.getElementById('mainView');
            if (mainView) {
                mainView.innerHTML = searchHtml;
                if (!isDoc) {
                    // Slight delay to ensure DOM is ready for the results injection
                    setTimeout(() => app.patient.searchDoctor(''), 0);
                }
            }
            
            // Re-bind validators and listeners
            if (isDoc) {
                const input = document.getElementById('patientSearchInputInside');
                if (input) {
                    input.addEventListener('input', (e) => {
                        let value = e.target.value.replace(/\D/g, '').slice(0, 14);
                        e.target.value = value;
                        input.style.borderColor = (value.length === 14) ? '#10b981' : '#e2e8f0';
                    });
                    input.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') app.doctor.searchPatient(input.value);
                    });
                }
            } else {
                const input = document.getElementById('doctorSearchInputInside');
                if (input) {
                    input.addEventListener('input', (e) => {
                        app.patient.searchDoctor(e.target.value);
                    });
                }
            }
            app.i18n.apply();
        },

        // Submit hospital registration form
        async submitHospitalRegistration(event) {
            event.preventDefault();
            const btn = document.getElementById('hrSubmitBtn');
            if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...'; }

            try {
                const formData = new FormData();
                formData.append('name', document.getElementById('hrName')?.value?.trim() || '');
                formData.append('location', document.getElementById('hrLocation')?.value?.trim() || '');
                formData.append('governorate', document.getElementById('hrGovernorate')?.value || '');
                formData.append('contactPhone', document.getElementById('hrPhone')?.value?.trim() || '');
                formData.append('contactEmail', document.getElementById('hrEmail')?.value?.trim() || '');
                const docFile = document.getElementById('hrDocument')?.files?.[0];
                if (docFile) formData.append('document', docFile);

                const response = await fetch('/api/hospital/register', {
                    method: 'POST',
                    body: formData
                });
                const data = await response.json();

                if (response.ok) {
                    const resultDiv = document.getElementById('hospitalRegForm');
                    if (resultDiv) {
                        resultDiv.outerHTML = `
                            <div style="text-align:center; padding:30px;">
                                <div style="width:70px;height:70px;border-radius:50%;background:linear-gradient(135deg,#10b981,#059669);display:flex;align-items:center;justify-content:center;margin:0 auto 16px;font-size:32px;color:white;">
                                    <i class="fa-solid fa-check"></i>
                                </div>
                                <h3 style="color:#10b981;">Registration Submitted!</h3>
                                <p class="text-muted">Your hospital has been submitted for review. You will be contacted via email or phone within 2-3 business days.</p>
                            </div>`;
                    }
                } else {
                    alert('Error: ' + (data.message || 'Registration failed. Please try again.'));
                    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit for Review'; }
                }
            } catch (err) {
                console.error('Hospital registration failed:', err);
                alert('An error occurred. Please check your connection and try again.');
                if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit for Review'; }
            }
        },

        // Show nearby services widget for patients based on their governorate
        async showNearbyServices(governorate) {
            if (!governorate) return;
            try {
                const data = await fetch(`/api/users/nearby?governorate=${encodeURIComponent(governorate)}`).then(r => r.json());
                const container = document.getElementById('nearbyServicesWidget');
                if (!container) return;

                const hasData = (data.hospitals?.length || data.doctors?.length || data.pharmacies?.length);
                if (!hasData) { container.innerHTML = ''; return; }

                container.innerHTML = `
                    <div class="card stagger-1" style="border-top: 4px solid var(--primary); margin-top: 24px;">
                        <h3><i class="fa-solid fa-location-crosshairs" style="color:var(--primary);"></i> Nearest Services in ${governorate}</h3>
                        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-top: 16px;">
                            ${data.hospitals?.length ? `
                                <div>
                                    <h4 style="color:var(--primary); margin-bottom:8px;"><i class="fa-solid fa-hospital"></i> Hospitals</h4>
                                    ${data.hospitals.map(h => `
                                        <div style="padding:8px;border-radius:6px;background:var(--surface-2);margin-bottom:6px;">
                                            <strong>${h.name}</strong><br>
                                            <small class="text-muted">${h.location}</small>
                                        </div>`).join('')}
                                </div>` : ''}
                            ${data.doctors?.length ? `
                                <div>
                                    <h4 style="color:var(--primary); margin-bottom:8px;"><i class="fa-solid fa-user-doctor"></i> Doctors</h4>
                                    ${data.doctors.map(d => `
                                        <div style="padding:8px;border-radius:6px;background:var(--surface-2);margin-bottom:6px;">
                                            <strong>Dr. ${d.name}</strong><br>
                                            <small class="text-muted">${d.specialization || 'General'}</small>
                                        </div>`).join('')}
                                </div>` : ''}
                            ${data.pharmacies?.length ? `
                                <div>
                                    <h4 style="color:var(--primary); margin-bottom:8px;"><i class="fa-solid fa-prescription-bottle-medical"></i> Pharmacies</h4>
                                    ${data.pharmacies.map(p => `
                                        <div style="padding:8px;border-radius:6px;background:var(--surface-2);margin-bottom:6px;">
                                            <strong>${p.name}</strong><br>
                                            <small class="text-muted">${p.address || p.city}</small>
                                        </div>`).join('')}
                                </div>` : ''}
                        </div>
                    </div>`;
            } catch (err) {
                console.warn('Could not load nearby services:', err);
            }
        },


        async showAptBooking(preSelect = null) {
            try {
                // Fetch regular doctors and hospital doctors
                const docs = await app.api('/api/users/doctors');
                const hdocs = await app.api('/api/hospital/all-doctors'); 
                
                window.availableDoctorsForApt = docs;
                window.availableHospitalDoctorsForApt = hdocs;

                const isHospitalPre = preSelect && (preSelect.hDocId || preSelect.hId);
                
                const html = `
                    <div class="px-4 md:px-8 py-8 animate-fade-in max-w-2xl mx-auto space-y-8">
                        <div class="space-y-2 text-center">
                            <h1 class="text-3xl font-black text-surface-900 tracking-tight" data-i18n="book_apt">Book Appointment</h1>
                            <p class="text-surface-500 font-medium">Secure your next clinical consultation in seconds.</p>
                        </div>

                        <div class="glass-card p-8 border-t-4 border-t-primary-600 space-y-8 shadow-2xl shadow-primary-900/5">
                            <div class="space-y-6">
                                <div class="space-y-2">
                                    <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Consultation Type</label>
                                    <div class="grid grid-cols-2 gap-4">
                                        <button onclick="document.getElementById('aptType').value='private'; app.ui.toggleAptDocType()" class="flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all gap-2 ${!isHospitalPre ? 'bg-primary-50 border-primary-600 text-primary-600' : 'bg-surface-50 border-surface-100 text-surface-400 hover:border-primary-200'}">
                                            <i class="fa-solid fa-user-doctor text-xl"></i>
                                            <span class="text-[10px] font-black uppercase">Private Practice</span>
                                        </button>
                                        <button onclick="document.getElementById('aptType').value='hospital'; app.ui.toggleAptDocType()" class="flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all gap-2 ${isHospitalPre ? 'bg-primary-50 border-primary-600 text-primary-600' : 'bg-surface-50 border-surface-100 text-surface-400 hover:border-primary-200'}">
                                            <i class="fa-solid fa-hospital text-xl"></i>
                                            <span class="text-[10px] font-black uppercase">Hospital Visit</span>
                                        </button>
                                    </div>
                                    <select id="aptType" class="hidden">
                                        <option value="private" ${!isHospitalPre ? 'selected' : ''}>Private</option>
                                        <option value="hospital" ${isHospitalPre ? 'selected' : ''}>Hospital</option>
                                    </select>
                                </div>

                                <div id="privateDocGroup" class="space-y-2 ${isHospitalPre ? 'hidden' : 'animate-fade-in'}">
                                    <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Select Professional</label>
                                    <div class="relative">
                                        <i class="fa-solid fa-user-md absolute left-4 top-1/2 -translate-y-1/2 text-surface-300"></i>
                                        <select id="aptDocId" class="w-full pl-12 pr-4 py-3.5 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none font-bold text-surface-900 appearance-none" onchange="app.ui.updateAptSlots()">
                                            <option value="">-- Choose specialist --</option>
                                            ${docs.map(d => `<option value="${d.id}" ${(!isHospitalPre && preSelect && preSelect.doctorId === d.id) ? 'selected' : ''}>${d.name} (${d.specialization || 'General'})</option>`).join('')}
                                        </select>
                                    </div>
                                </div>

                                <div id="hospitalDocGroup" class="space-y-2 ${!isHospitalPre ? 'hidden' : 'animate-fade-in'}">
                                    <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Select Hospital Staff</label>
                                    <div class="relative">
                                        <i class="fa-solid fa-hospital-user absolute left-4 top-1/2 -translate-y-1/2 text-surface-300"></i>
                                        <select id="aptHDocId" class="w-full pl-12 pr-4 py-3.5 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none font-bold text-surface-900 appearance-none" onchange="app.ui.updateAptSlots()">
                                            <option value="">-- Choose clinician --</option>
                                            ${hdocs.map(d => `<option value="${d.id}" ${(isHospitalPre && preSelect.hDocId == d.id) ? 'selected' : ''}>${d.name} - ${d.Hospital?.name || 'Hospital'}</option>`).join('')}
                                        </select>
                                    </div>
                                </div>

                                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1" data-i18n="date_label">Preferred Date</label>
                                        <div class="relative">
                                            <i class="fa-solid fa-calendar-day absolute left-4 top-1/2 -translate-y-1/2 text-surface-300"></i>
                                            <input type="date" id="aptDate" class="w-full pl-12 pr-4 py-3.5 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none font-bold text-surface-900" onchange="app.ui.updateAptSlots()" value="${new Date().toISOString().split('T')[0]}">
                                        </div>
                                    </div>
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1" data-i18n="time_label">Available Timeslot</label>
                                        <div class="relative">
                                            <i class="fa-solid fa-clock absolute left-4 top-1/2 -translate-y-1/2 text-surface-300"></i>
                                            <select id="aptTime" class="w-full pl-12 pr-4 py-3.5 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none font-bold text-surface-900 appearance-none">
                                                <option value=""> -- Select -- </option>
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div class="flex flex-col md:flex-row gap-4 pt-4">
                                <button class="flex-1 py-4 bg-surface-100 text-surface-600 rounded-2xl font-black text-sm hover:bg-surface-200 transition-all active:scale-95" onclick="app.ui.renderAppointments()">
                                    Cancel
                                </button>
                                <button class="flex-[2] py-4 bg-primary-600 text-white rounded-2xl font-black text-sm shadow-xl shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95 flex items-center justify-center gap-3" onclick="app.patient.confirmApt()">
                                    <i class="fa-solid fa-check"></i>
                                    <span>Confirm Reservation</span>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
                const mainView = document.getElementById('mainView');
                if (mainView) mainView.innerHTML = html;
                app.i18n.apply();
                app.ui.updateAptSlots();
            } catch (err) {
                console.error("Booking page error", err);
            }
        },

        toggleAptDocType() {
            const type = document.getElementById('aptType').value;
            const privateGroup = document.getElementById('privateDocGroup');
            const hospitalGroup = document.getElementById('hospitalDocGroup');
            if (type === 'private') {
                privateGroup.classList.remove('hidden');
                hospitalGroup.classList.add('hidden');
                document.getElementById('aptHDocId').value = '';
            } else {
                privateGroup.classList.add('hidden');
                hospitalGroup.classList.remove('hidden');
                document.getElementById('aptDocId').value = '';
            }
            this.updateAptSlots();
        },

        updateAptSlots() {
            const type = document.getElementById('aptType').value;
            const docId = (type === 'private') ? document.getElementById('aptDocId').value : document.getElementById('aptHDocId').value;
            const dateStr = document.getElementById('aptDate').value;
            const timeSelect = document.getElementById('aptTime');
            if (!timeSelect) return;
            
            timeSelect.innerHTML = '<option value="">-- Select Time --</option>';

            if (!docId || !dateStr) {
                return;
            }

            let doc;
            if (type === 'private') {
                if (!window.availableDoctorsForApt) return;
                doc = window.availableDoctorsForApt.find(d => String(d.id) === String(docId));
            } else {
                if (!window.availableHospitalDoctorsForApt) return;
                doc = window.availableHospitalDoctorsForApt.find(d => String(d.id) === String(docId));
            }

            // Normalization & Default Slots (9:00 - 17:00)
            const schedule = doc?.schedule;
            
            // Check if schedule is effectively empty
            const isEmptyObject = schedule && !Array.isArray(schedule) && 
                                 (!schedule.days || schedule.days.length === 0) && 
                                 (!schedule.slots || schedule.slots.length === 0);
            const isEmptyArray = Array.isArray(schedule) && schedule.length === 0;

            if (!doc || !schedule || isEmptyObject || isEmptyArray) {
                // Return default working hours if no explicit schedule exists
                const defaultSlots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
                defaultSlots.forEach(s => {
                    const option = document.createElement('option');
                    option.value = s;
                    option.textContent = s;
                    timeSelect.appendChild(option);
                });
                return;
            }

            // Day calculation (Local Time)
            const [y, m, d] = dateStr.split('-');
            const dateObj = new Date(y, m - 1, d);
            const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
            
            // Find specific day in array format
            let daySchedule = null;
            if (Array.isArray(schedule)) {
                daySchedule = schedule.find(s => s.day === dayName);
            } else if (schedule.days && Array.isArray(schedule.days)) {
                // Secondary check for legacy object format { days: [...] }
                daySchedule = schedule.days.find(s => s.day === dayName);
            }

            if (daySchedule && daySchedule.slots && daySchedule.slots.length > 0) {
                daySchedule.slots.forEach(s => {
                    const option = document.createElement('option');
                    option.value = s;
                    option.textContent = s;
                    timeSelect.appendChild(option);
                });
            } else {
                const option = document.createElement('option');
                option.value = "";
                option.textContent = "No slots available";
                timeSelect.appendChild(option);
            }
        },


        toggleSidebar() {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) {
                sidebar.classList.toggle('open');
                const overlay = document.getElementById('sidebarOverlay');
                if (overlay) overlay.style.display = sidebar.classList.contains('open') ? 'block' : 'none';
            }
        },

        closeSidebar() {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) {
                sidebar.classList.remove('open');
                const overlay = document.getElementById('sidebarOverlay');
                if (overlay) overlay.style.display = 'none';
            }
        },

        // Family Member UI Functions
        showAddFamilyMemberForm() {
            const form = document.getElementById('familyMemberFormContainer');
            if (form) {
                form.classList.remove('hidden');
                document.getElementById('familyFormTitle').textContent = 'Add Family Member';
                // Clear form fields
                document.getElementById('familyFullName').value = '';
                document.getElementById('familyAge').value = '';
                document.getElementById('familyDOB').value = '';
                document.getElementById('familyGender').value = '';
                document.getElementById('familyRelationship').value = '';
                document.getElementById('familyNationalId').value = '';
                document.getElementById('familyBloodType').value = '';
                document.getElementById('familyAllergies').value = '';
                document.getElementById('familyConditions').value = '';
                document.getElementById('familyMedications').value = '';
                document.getElementById('familyNotes').value = '';
                app.currentFamilyMemberId = null;
            }
        },

        hideFamilyMemberForm() {
            const form = document.getElementById('familyMemberFormContainer');
            if (form) {
                form.classList.add('hidden');
                app.currentFamilyMemberId = null;
            }
        },

        showEditFamilyMemberForm(memberId, member) {
            const form = document.getElementById('familyMemberFormContainer');
            if (form) {
                form.classList.remove('hidden');
                document.getElementById('familyFormTitle').textContent = 'Edit Family Member';
                document.getElementById('familyFullName').value = member.fullName || '';
                document.getElementById('familyAge').value = member.age || '';
                document.getElementById('familyDOB').value = member.dateOfBirth || '';
                document.getElementById('familyGender').value = member.gender || '';
                document.getElementById('familyRelationship').value = member.relationship || '';
                document.getElementById('familyNationalId').value = member.nationalId || '';
                document.getElementById('familyBloodType').value = member.bloodType || '';
                document.getElementById('familyAllergies').value = (member.allergies || []).join(', ');
                document.getElementById('familyConditions').value = (member.chronicConditions || []).join(', ');
                document.getElementById('familyMedications').value = (member.medications || []).join(', ');
                document.getElementById('familyNotes').value = member.medicalNotes || '';
                app.currentFamilyMemberId = memberId;
            }
        },

        async renderAdminPanel() {
            try {
                const apps = await app.api('/api/admin/applications');
                const users = await app.api('/api/admin/users');
                const html = `
                    <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                        <div class="space-y-2">
                            <h1 class="text-3xl font-black text-surface-900 tracking-tight" data-i18n="admin_panel">Administrative Portal</h1>
                            <p class="text-surface-500 font-medium">Control center for credential verification and system oversight.</p>
                        </div>

                        <div class="glass-card overflow-hidden shadow-2xl shadow-surface-900/5 border-t-4 border-t-primary-600">
                            <div class="p-6 border-b border-surface-100 bg-surface-50/50 flex items-center justify-between">
                                <h2 class="font-black text-surface-900 flex items-center gap-3">
                                    <i class="fa-solid fa-file-shield text-primary-600"></i>
                                    <span data-i18n="pending_apps">Specialist Applications</span>
                                </h2>
                                <span class="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-[10px] font-black uppercase tracking-widest">
                                    ${apps.length} PENDING
                                </span>
                            </div>
                            
                            <div class="overflow-x-auto">
                                <table class="w-full text-left border-separate border-spacing-0">
                                    <thead>
                                        <tr class="text-[10px] font-black text-surface-400 uppercase tracking-widest bg-surface-50/30">
                                            <th class="px-6 py-4 border-b border-surface-100">Practitioner</th>
                                            <th class="px-6 py-4 border-b border-surface-100">Verification Assets</th>
                                            <th class="px-6 py-4 border-b border-surface-100 text-right">Decision Engine</th>
                                        </tr>
                                    </thead>
                                    <tbody class="divide-y divide-surface-100">
                                        ${apps.length ? apps.map(a => `
                                            <tr class="hover:bg-surface-50/50 transition-colors">
                                                <td class="px-6 py-5">
                                                    <div class="flex items-center gap-3">
                                                        <div class="w-10 h-10 bg-primary-100 text-primary-700 rounded-xl flex items-center justify-center font-black">
                                                            ${(a.userId?.name || '?').charAt(0)}
                                                        </div>
                                                        <div>
                                                            <p class="font-black text-surface-900 text-sm">${a.userId?.name || 'Unknown'}</p>
                                                            <p class="text-[10px] text-surface-400 font-bold">UID: ${a.userId?._id || a.userId}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td class="px-6 py-5">
                                                    <a href="${a.docUrl}" target="_blank" class="inline-flex items-center gap-2 px-4 py-2 bg-white border border-surface-200 rounded-xl text-xs font-black text-surface-700 hover:border-primary-500 hover:text-primary-600 transition-all shadow-sm">
                                                        <i class="fa-solid fa-file-pdf"></i>
                                                        Credentials Review
                                                    </a>
                                                </td>
                                                <td class="px-6 py-5 text-right">
                                                    <div class="flex items-center justify-end gap-2">
                                                        <button class="px-4 py-2 bg-danger/10 text-danger rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-danger hover:text-white transition-all" onclick="app.admin.reject('${a._id}')">
                                                            REJECT
                                                        </button>
                                                        <button class="px-4 py-2 bg-success text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-success/10 hover:bg-green-600 transition-all" onclick="app.admin.approve('${a._id}')">
                                                            APPROVE
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        `).join('') : `
                                            <tr>
                                                <td colspan="3" class="px-6 py-20 text-center">
                                                    <div class="space-y-3">
                                                        <i class="fa-solid fa-clipboard-check text-4xl text-surface-200"></i>
                                                        <p class="text-surface-500 font-bold">Registry queue is empty.</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        `}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                `;
                const mainView = document.getElementById('mainView');
                if (mainView) mainView.innerHTML = html;
                app.i18n.apply();
            } catch (err) {
                console.error("Admin implementation error", err);
            }
        },

        renderSettings() {
            const html = `
                <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-4xl mx-auto">
                    <div class="space-y-2 text-center md:text-left">
                        <h1 class="text-4xl font-black text-surface-900 tracking-tight" data-i18n="nav_settings">Account Control</h1>
                        <p class="text-surface-500 font-medium">Configure your clinical workspace and manage household access.</p>
                    </div>

                    <div class="grid grid-cols-1 gap-8">
                        <!-- Preferences Card -->
                        <div class="glass-card p-8 border-l-4 border-l-primary-600 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-primary-900/5">
                            <div class="flex items-center gap-4">
                                <div class="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center text-primary-600">
                                    <i class="fa-solid fa-language text-xl"></i>
                                </div>
                                <div>
                                    <h3 class="font-black text-surface-900">System Localization</h3>
                                    <p class="text-[10px] text-surface-400 font-bold uppercase tracking-widest mt-0.5">Primary Display Language</p>
                                </div>
                            </div>
                            <button class="px-8 py-3 bg-surface-900 text-white rounded-2xl text-xs font-black shadow-xl hover:bg-black transition-all active:scale-95 flex items-center gap-3 group" onclick="app.i18n.toggle()">
                                <i class="fa-solid fa-globe group-hover:rotate-12 transition-transform"></i>
                                <span>${app.lang === 'en' ? 'SWITCH TO ARABIC' : 'SWITCH TO ENGLISH'}</span>
                            </button>
                        </div>

                        <!-- Family Members Management -->
                        <div class="glass-card p-8 space-y-8 border-t-8 border-t-primary-600 shadow-2xl shadow-primary-900/5">
                            <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                <div class="space-y-1">
                                    <h2 class="text-2xl font-black text-surface-900 flex items-center gap-3">
                                        <i class="fa-solid fa-people-roof text-primary-600"></i>
                                        Household Registry
                                    </h2>
                                    <p class="text-xs text-surface-500 font-medium">Consolidate medical records for your dependents.</p>
                                </div>
                                <button class="px-6 py-4 bg-primary-600 text-white rounded-2xl font-black text-xs shadow-xl shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95 flex items-center justify-center gap-3" onclick="app.ui.showAddFamilyMemberForm()">
                                    <i class="fa-solid fa-plus"></i>
                                    <span>REGISTER MEMBER</span>
                                </button>
                            </div>

                            <div id="familyMembersContainer" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                <!-- Members injected here -->
                                <div class="col-span-full py-16 flex flex-col items-center justify-center text-surface-300 space-y-4">
                                    <div class="w-10 h-10 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin"></div>
                                    <p class="font-black text-[10px] uppercase tracking-widest">Querying household data...</p>
                                </div>
                            </div>
                        </div>

                        <!-- Add/Edit Family Member Form (Hidden Overlay) -->
                        <div id="familyMemberFormContainer" class="hidden fixed inset-0 z-[100] flex items-center justify-center p-4">
                            <div class="absolute inset-0 bg-surface-900/80 backdrop-blur-md" onclick="app.ui.hideFamilyMemberForm()"></div>
                            <div class="relative glass-card p-8 md:p-10 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-8 animate-slide-up shadow-2xl border-2 border-primary-50">
                                <div class="flex items-center justify-between">
                                    <div class="space-y-1">
                                        <h2 id="familyFormTitle" class="text-2xl font-black text-surface-900">Patient Registration</h2>
                                        <p class="text-[10px] text-surface-400 font-bold uppercase tracking-widest">Clinical Subject Details</p>
                                    </div>
                                    <button class="w-12 h-12 bg-surface-50 text-surface-400 rounded-2xl flex items-center justify-center hover:bg-danger/10 hover:text-danger transition-all shadow-inner" onclick="app.ui.hideFamilyMemberForm()">
                                        <i class="fa-solid fa-times"></i>
                                    </button>
                                </div>

                                <form onsubmit="app.family.saveFamilyMember(event)" class="space-y-6">
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Legal Designation *</label>
                                        <input type="text" id="familyFullName" required placeholder="Full legal name" class="w-full px-5 py-4 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 outline-none font-bold text-surface-900 transition-all">
                                    </div>

                                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div class="space-y-2">
                                            <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Current Age</label>
                                            <input type="number" id="familyAge" class="w-full px-5 py-4 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold">
                                        </div>
                                        <div class="space-y-2">
                                            <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Date of Birth</label>
                                            <input type="date" id="familyDOB" class="w-full px-5 py-4 bg-surface-50 border border-surface-200 rounded-2xl focus:ring-4 focus:ring-primary-500/10 outline-none font-bold uppercase text-[10px]">
                                        </div>
                                    </div>

                                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div class="space-y-2">
                                            <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Biological Gender *</label>
                                            <select id="familyGender" required class="w-full px-5 py-4 bg-surface-50 border border-surface-200 rounded-2xl appearance-none font-black text-xs tracking-widest uppercase">
                                                <option value="">SELECT...</option>
                                                <option value="male">MALE</option>
                                                <option value="female">FEMALE</option>
                                                <option value="other">OTHER</option>
                                            </select>
                                        </div>
                                        <div class="space-y-2">
                                            <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Legal Kinship *</label>
                                            <select id="familyRelationship" required class="w-full px-5 py-4 bg-surface-50 border border-surface-200 rounded-2xl appearance-none font-black text-xs tracking-widest uppercase">
                                                <option value="">CHOOS...</option>
                                                <option value="spouse">SPOUSE</option>
                                                <option value="son">SON / DAUGHTER</option>
                                                <option value="parent">PARENT</option>
                                                <option value="dependent">DEPENDENT</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div class="space-y-2">
                                            <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Hematology Profile</label>
                                            <select id="familyBloodType" class="w-full px-5 py-4 bg-surface-50 border border-surface-200 rounded-2xl appearance-none font-black text-xs tracking-widest">
                                                <option value="">UNKNOWN</option>
                                                <option value="O+">O+</option><option value="O-">O-</option>
                                                <option value="A+">A+</option><option value="AB+">AB+</option>
                                            </select>
                                        </div>
                                        <div class="space-y-2">
                                            <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest ml-1">Critical Allergies</label>
                                            <input type="text" id="familyAllergies" placeholder="Multiple entries split by comma" class="w-full px-5 py-4 bg-surface-50 border border-surface-200 rounded-2xl outline-none font-bold">
                                        </div>
                                    </div>

                                    <button type="submit" class="w-full py-5 bg-primary-600 text-white rounded-3xl font-black text-sm shadow-2xl shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95 flex items-center justify-center gap-3">
                                        <i class="fa-solid fa-shield-halved"></i>
                                        <span>SYNCHRONIZE MEDICAL IDENTITY</span>
                                    </button>
                                </form>
                            </div>
                        </div>

                        <button class="w-full py-6 bg-surface-50 hover:bg-danger/10 text-surface-400 hover:text-danger rounded-3xl font-black text-xs tracking-[0.2em] transition-all border-2 border-dashed border-surface-200 hover:border-danger/30 active:scale-[0.98]" onclick="app.auth.logout()">
                            SECURE SESSION LOGOUT
                        </button>
                    </div>
                </div>
            `;
            const mainView = document.getElementById('mainView');
            if (mainView) mainView.innerHTML = html;
            app.family.loadFamilyMembers();
            app.i18n.apply();
        },

        renderDoctorDashboard() {
            const mainView = document.getElementById('mainView');
            if (!mainView) return;
            mainView.innerHTML = `
                <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 class="text-3xl font-black text-surface-900 tracking-tight" data-i18n="doctor_welcome">Welcome, Doctor</h1>
                            <p class="text-surface-500 font-medium">Manage your patients and review your upcoming schedule.</p>
                        </div>
                        <div class="flex items-center gap-3">
                            <button class="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-200" onclick="app.ui.showView('doctors')">
                                <i class="fa-solid fa-search"></i>
                                <span>Find Patient</span>
                            </button>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div class="lg:col-span-2 space-y-6">
                            <div class="flex items-center justify-between">
                                <h2 class="text-xl font-black text-surface-900 flex items-center gap-3">
                                    <div class="w-1.5 h-6 bg-primary-600 rounded-full"></div>
                                    <span data-i18n="nav_appointments">Upcoming Appointments</span>
                                </h2>
                            </div>
                            <div id="doctorBookedApts" class="glass-card overflow-hidden min-h-[300px] flex flex-col">
                                <div class="p-12 flex flex-col items-center justify-center text-surface-300 space-y-4 flex-1">
                                    <div class="w-16 h-16 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin"></div>
                                    <p class="font-bold text-surface-400">Syncing with schedule...</p>
                                </div>
                            </div>
                        </div>

                        <div class="lg:col-span-1 space-y-6">
                             <div class="glass-card p-6 bg-primary-600 text-white border-none shadow-2xl shadow-primary-200 relative overflow-hidden group">
                                <div class="absolute -right-4 -top-4 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
                                <div class="relative z-10 space-y-4">
                                    <div class="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                                        <i class="fa-solid fa-users text-2xl"></i>
                                    </div>
                                    <div>
                                        <h3 class="text-lg font-black">Patients Center</h3>
                                        <p class="text-sm font-medium text-primary-100 mt-1 opacity-80">Access full medical histories and write prescriptions securely.</p>
                                    </div>
                                    <button class="w-full py-3 bg-white text-primary-600 rounded-xl font-black text-sm hover:bg-primary-50 transition-all active:scale-95" onclick="app.ui.showView('doctors')">
                                        Access Directory
                                    </button>
                                </div>
                            </div>

                            <div class="glass-card p-6 space-y-4 border-b-4 border-b-warning">
                                <div class="flex items-center justify-between">
                                    <h3 class="font-black text-surface-900">Recent Messages</h3>
                                    <i class="fa-solid fa-comment-dots text-warning"></i>
                                </div>
                                <p class="text-sm font-medium text-surface-500">Communicate with your patients in real-time through our secure portal.</p>
                                <button class="text-sm font-black text-primary-600 hover:underline" onclick="app.ui.showView('messages')">Go to Messages →</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            app.doctor.loadDashboardAppointments();
            app.i18n.apply();
        },

        renderHospitalDashboard() {
            const mainView = document.getElementById('mainView');
            if (!mainView) return;
            mainView.innerHTML = `
                <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 class="text-3xl font-black text-surface-900 tracking-tight" data-i18n="hosp_dash_welcome">Hospital Dashboard</h1>
                            <p class="text-surface-500 font-medium">Full administration and oversight of clinical services.</p>
                        </div>
                        <div class="flex items-center gap-3">
                            <button class="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-all shadow-lg shadow-primary-200" onclick="app.hospital.showAddDoctorForm()">
                                <i class="fa-solid fa-plus"></i>
                                <span>Add Staff</span>
                            </button>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div class="glass-card p-6 border-b-4 border-b-primary-600 group cursor-pointer hover:bg-primary-600 transition-all" onclick="app.ui.renderHospitalDoctorManagement()">
                            <div class="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center text-primary-600 group-hover:bg-white transition-all mb-4">
                                <i class="fa-solid fa-user-doctor text-xl"></i>
                            </div>
                            <h3 class="text-lg font-black text-surface-900 group-hover:text-white transition-colors" data-i18n="nav_doctor_management">Staff Directory</h3>
                            <p class="text-sm font-medium text-surface-500 group-hover:text-primary-100 mt-1 opacity-80">Add and manage medical personnel.</p>
                        </div>
                        
                        <div class="glass-card p-6 border-b-4 border-b-secondary group cursor-pointer hover:bg-secondary transition-all" onclick="app.ui.renderHospitalProfile()">
                            <div class="w-12 h-12 bg-secondary/10 rounded-2xl flex items-center justify-center text-secondary group-hover:bg-white transition-all mb-4">
                                <i class="fa-solid fa-hospital text-xl"></i>
                            </div>
                            <h3 class="text-lg font-black text-surface-900 group-hover:text-white transition-colors" data-i18n="nav_hospital_profile">Public Profile</h3>
                            <p class="text-sm font-medium text-surface-500 group-hover:text-secondary-100 mt-1 opacity-80">Edit hospital details and location.</p>
                        </div>

                        <div class="glass-card p-6 border-b-4 border-b-warning group cursor-pointer hover:bg-warning transition-all" onclick="app.ui.showView('messages')">
                            <div class="w-12 h-12 bg-warning/10 rounded-2xl flex items-center justify-center text-warning group-hover:bg-white transition-all mb-4">
                                <i class="fa-solid fa-comments text-xl"></i>
                            </div>
                            <h3 class="text-lg font-black text-surface-900 group-hover:text-white transition-colors" data-i18n="nav_messages">Service Inbox</h3>
                            <p class="text-sm font-medium text-surface-500 group-hover:text-warning-100 mt-1 opacity-80">Patient support and inquiries.</p>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div class="space-y-6">
                            <div class="flex items-center justify-between">
                                <h2 class="text-xl font-black text-surface-900 flex items-center gap-3">
                                    <div class="w-1.5 h-6 bg-primary-600 rounded-full"></div>
                                    <span data-i18n="recent_doctors">Recently Joined</span>
                                </h2>
                                <button class="text-sm font-black text-primary-600 hover:underline" onclick="app.ui.renderHospitalDoctorManagement()">Manage All</button>
                            </div>
                            <div id="hospitalDashboardDoctors" class="glass-card p-4 min-h-[200px]">
                                <div class="p-8 flex items-center justify-center text-surface-300">
                                    <i class="fa-solid fa-circle-notch fa-spin text-2xl"></i>
                                </div>
                            </div>
                        </div>

                        <div class="space-y-6">
                            <div class="flex items-center justify-between">
                                <h2 class="text-xl font-black text-surface-900 flex items-center gap-3">
                                    <div class="w-1.5 h-6 bg-secondary rounded-full"></div>
                                    <span data-i18n="nav_appointments">Activity Feed</span>
                                </h2>
                            </div>
                            <div id="hospitalRecentApts" class="glass-card p-4 min-h-[200px]">
                                <div class="p-8 flex items-center justify-center text-surface-300">
                                    <i class="fa-solid fa-circle-notch fa-spin text-2xl"></i>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            app.hospital.loadDashboardData();
            app.i18n.apply();
        },

        renderHospitalDoctorManagement() {
            const mainView = document.getElementById('mainView');
            if (!mainView) return;
            mainView.innerHTML = `
                <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 class="text-3xl font-black text-surface-900 tracking-tight">Staff Management</h1>
                            <p class="text-surface-500 font-medium tracking-tight">Add, remove, and manage your hospital medical personnel.</p>
                        </div>
                        <button class="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-2xl font-black hover:bg-primary-700 transition-all shadow-lg shadow-primary-200" onclick="app.hospital.showAddDoctorForm()">
                            <i class="fa-solid fa-plus"></i>
                            <span>Add New Doctor</span>
                        </button>
                    </div>

                    <div id="hospitalDoctorFormContainer" class="hidden">
                        <div class="glass-card p-8 border-t-4 border-t-primary-600 space-y-8">
                            <div class="flex items-center justify-between">
                                <h2 class="text-xl font-black text-surface-900 flex items-center gap-3">
                                    <i class="fa-solid fa-user-plus text-primary-600"></i>
                                    <span>Register New Doctor</span>
                                </h2>
                                <button class="w-8 h-8 flex items-center justify-center text-surface-400 hover:text-surface-900 transition-colors" onclick="app.hospital.hideAddDoctorForm()">
                                    <i class="fa-solid fa-times"></i>
                                </button>
                            </div>
                            
                            <form id="addHospitalDoctorForm" onsubmit="app.hospital.submitAddDoctor(event)" class="space-y-6">
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div class="space-y-2">
                                        <label class="text-xs font-black text-surface-400 uppercase tracking-widest">Doctor Name</label>
                                        <input type="text" id="hdocName" required placeholder="Full professional name" class="w-full px-4 py-3 bg-surface-50/50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-600 transition-all outline-none font-bold text-surface-900">
                                    </div>
                                    <div class="space-y-2">
                                        <label class="text-xs font-black text-surface-400 uppercase tracking-widest">Specialization</label>
                                        <select id="hdocSpecialization" class="w-full px-4 py-3 bg-surface-50/50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-600 transition-all outline-none font-bold text-surface-900 appearance-none" required>
                                            <option value="">Select Specialization...</option>
                                            <option value="General">General</option>
                                            <option value="Cardiology">Cardiology</option>
                                            <option value="Pediatrics">Pediatrics</option>
                                            <option value="Dermatology">Dermatology</option>
                                            <option value="Orthopedics">Orthopedics</option>
                                            <option value="Neurology">Neurology</option>
                                            <option value="Internal Medicine">Internal Medicine</option>
                                        </select>
                                    </div>
                                </div>
                                
                                <div class="space-y-4">
                                    <div class="flex items-center justify-between">
                                        <label class="text-xs font-black text-surface-400 uppercase tracking-widest">Availability Schedule</label>
                                        <button type="button" class="text-xs font-black text-primary-600 hover:underline" onclick="app.hospital.addScheduleRow()">+ Add Day</button>
                                    </div>
                                    <div id="hdocScheduleItems" class="space-y-3">
                                        <div class="flex items-center gap-3 animate-slide-in">
                                            <select class="sched-day px-4 py-2.5 bg-surface-50/50 border border-surface-200 rounded-xl font-bold text-surface-900 flex-none w-32 outline-none">
                                                <option value="Monday">Monday</option>
                                                <option value="Tuesday">Tuesday</option>
                                                <option value="Wednesday">Wednesday</option>
                                                <option value="Thursday">Thursday</option>
                                                <option value="Friday">Friday</option>
                                                <option value="Saturday">Saturday</option>
                                                <option value="Sunday">Sunday</option>
                                            </select>
                                            <input type="text" class="sched-slots flex-1 px-4 py-2.5 bg-surface-50/50 border border-surface-200 rounded-xl font-bold text-surface-900 outline-none" placeholder="e.g. 09:00, 10:00, 14:00">
                                            <button type="button" class="w-10 h-10 flex items-center justify-center text-danger hover:bg-danger/10 rounded-xl transition-all" onclick="this.parentElement.remove()">
                                                <i class="fa-solid fa-trash-can"></i>
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div class="flex items-center justify-end gap-3 pt-4 border-t border-surface-100">
                                    <button type="button" class="px-6 py-2.5 text-surface-500 font-bold hover:text-surface-900 transition-colors" onclick="app.hospital.hideAddDoctorForm()">Cancel</button>
                                    <button type="submit" class="px-8 py-2.5 bg-primary-600 text-white rounded-xl font-black shadow-lg shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95">Verify & Add Doctor</button>
                                </div>
                            </form>
                        </div>
                    </div>

                    <div class="space-y-6">
                         <div class="flex items-center justify-between">
                            <h2 class="text-xl font-black text-surface-900 flex items-center gap-3">
                                <div class="w-1.5 h-6 bg-primary-600 rounded-full"></div>
                                <span>Active Staff Directory</span>
                            </h2>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="hospitalDoctorList">
                            <div class="col-span-full py-20 text-center animate-pulse">
                                <i class="fa-solid fa-circle-notch fa-spin text-surface-200 text-3xl mb-3"></i>
                                <p class="text-surface-400 font-bold">Synchronizing personnel records...</p>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            app.hospital.loadDoctors();
        },

        async renderHospitalProfile() {
            try {
                const hospitalId = app.user.id;
                const hospital = await app.api(`/api/hospital/${hospitalId}`);

                const mainView = document.getElementById('mainView');
                if (!mainView) return;
                mainView.innerHTML = `
                    <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div>
                                <h1 class="text-3xl font-black text-surface-900 tracking-tight">Clinical Profile</h1>
                                <p class="text-surface-500 font-medium tracking-tight">Public information displayed to patients and staff.</p>
                            </div>
                        </div>

                        <div class="flex flex-col lg:flex-row gap-8">
                            <div class="lg:w-1/3">
                                <div class="glass-card p-8 border-t-4 border-t-primary-600 space-y-6 text-center">
                                    <div class="w-24 h-24 bg-primary-100 rounded-3xl flex items-center justify-center text-primary-600 mx-auto text-4xl font-black">
                                        <i class="fa-solid fa-hospital-user"></i>
                                    </div>
                                    <div class="space-y-1">
                                        <h3 class="text-xl font-black text-surface-900 leading-tight">${hospital.name}</h3>
                                        <p class="text-sm font-bold text-surface-400 tracking-wide uppercase">${hospital.governorate || 'Unspecified Region'}</p>
                                    </div>
                                    <div class="pt-4 flex flex-col gap-3">
                                        <div class="flex items-center gap-3 px-4 py-3 bg-surface-50/50 rounded-xl text-xs font-bold text-surface-600">
                                            <i class="fa-solid fa-calendar-check text-primary-500 w-5"></i>
                                            <span>Staff Verified</span>
                                        </div>
                                        <div class="flex items-center gap-3 px-4 py-3 bg-surface-50/50 rounded-xl text-xs font-bold text-surface-600">
                                            <i class="fa-solid fa-clock text-primary-500 w-5"></i>
                                            <span>24/7 Operations</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div class="lg:w-2/3">
                                <div class="glass-card p-8 space-y-8">
                                    <h2 class="text-xl font-black text-surface-900 flex items-center gap-3">
                                        <i class="fa-solid fa-file-pen text-primary-600"></i>
                                        <span>Identity & Contact Details</span>
                                    </h2>
                                    
                                    <form onsubmit="app.hospital.updateProfile(event)" class="space-y-6">
                                        <div class="space-y-2">
                                            <label class="text-xs font-black text-surface-400 uppercase tracking-widest">Organization Name</label>
                                            <input type="text" id="hprofName" value="${hospital.name}" class="w-full px-4 py-3 bg-surface-50/50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-600 transition-all outline-none font-bold text-surface-900">
                                        </div>

                                        <div class="space-y-2">
                                            <label class="text-xs font-black text-surface-400 uppercase tracking-widest">Physical Address</label>
                                            <div class="relative">
                                                <i class="fa-solid fa-map-pin absolute left-4 top-1/2 -translate-y-1/2 text-surface-300"></i>
                                                <input type="text" id="hprofLocation" value="${hospital.location}" class="w-full pl-12 pr-4 py-3 bg-surface-50/50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-600 transition-all outline-none font-bold text-surface-900">
                                            </div>
                                        </div>

                                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div class="space-y-2">
                                                <label class="text-xs font-black text-surface-400 uppercase tracking-widest">Governorate</label>
                                                <select id="hprofGovernorate" class="w-full px-4 py-3 bg-surface-50/50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-600 transition-all outline-none font-bold text-surface-900 appearance-none">
                                                    <option value="Cairo" ${hospital.governorate==='Cairo'?'selected':''}>Cairo</option>
                                                    <option value="Giza" ${hospital.governorate==='Giza'?'selected':''}>Giza</option>
                                                    <option value="Alexandria" ${hospital.governorate==='Alexandria'?'selected':''}>Alexandria</option>
                                                </select>
                                            </div>
                                            <div class="space-y-2">
                                                <label class="text-xs font-black text-surface-400 uppercase tracking-widest">Contact Phone</label>
                                                <input type="text" id="hprofPhone" value="${hospital.contactPhone || ''}" class="w-full px-4 py-3 bg-surface-50/50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-600 transition-all outline-none font-bold text-surface-900">
                                            </div>
                                        </div>

                                        <div class="space-y-2">
                                            <label class="text-xs font-black text-surface-400 uppercase tracking-widest">Administrative Email</label>
                                            <input type="email" id="hprofEmail" value="${hospital.contactEmail || ''}" class="w-full px-4 py-3 bg-surface-50/50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-600 transition-all outline-none font-bold text-surface-900">
                                        </div>

                                        <div class="pt-4">
                                            <button type="submit" class="w-full py-4 bg-primary-600 text-white rounded-2xl font-black shadow-xl shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95 flex items-center justify-center gap-3">
                                                <i class="fa-solid fa-save"></i>
                                                <span>Update Clinical Profile</span>
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            } catch (err) {
                console.error("Failed to load hospital profile", err);
                app.ui.toast("Failed to load profile", "error");
            }
        },

        renderHospitalSettings() {
            const mainView = document.getElementById('mainView');
            if (!mainView) return;
            mainView.innerHTML = `
                <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-2xl mx-auto">
                    <div class="space-y-2 text-center">
                        <h1 class="text-3xl font-black text-surface-900 tracking-tight">Security & Settings</h1>
                        <p class="text-surface-500 font-medium">Manage your administrative access and credentials.</p>
                    </div>

                    <div class="glass-card p-8 border-t-4 border-t-warning space-y-8">
                        <div class="flex items-center gap-4">
                            <div class="w-12 h-12 bg-warning/10 rounded-2xl flex items-center justify-center text-warning">
                                <i class="fa-solid fa-shield-halved text-2xl"></i>
                            </div>
                            <h2 class="text-xl font-black text-surface-900">Credential Management</h2>
                        </div>
                        
                        <form onsubmit="app.hospital.updateSettings(event)" class="space-y-6">
                            <div class="space-y-2">
                                <label class="text-xs font-black text-surface-400 uppercase tracking-widest">New Administrative Password</label>
                                <div class="relative">
                                    <i class="fa-solid fa-key absolute left-4 top-1/2 -translate-y-1/2 text-surface-300"></i>
                                    <input type="password" id="hsetNewPassword" required minlength="8" placeholder="Enter robust password" class="w-full pl-12 pr-4 py-3 bg-surface-50/50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-warning transition-all outline-none font-bold text-surface-900">
                                </div>
                            </div>

                            <div class="space-y-2">
                                <label class="text-xs font-black text-surface-400 uppercase tracking-widest">Confirm New Password</label>
                                <div class="relative">
                                    <i class="fa-solid fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-surface-300"></i>
                                    <input type="password" id="hsetConfirmPassword" required minlength="8" placeholder="Confirm robust password" class="w-full pl-12 pr-4 py-3 bg-surface-50/50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-warning transition-all outline-none font-bold text-surface-900">
                                </div>
                            </div>

                            <div class="pt-4">
                                <button type="submit" class="w-full py-4 bg-surface-900 text-white rounded-2xl font-black shadow-xl shadow-surface-900/20 hover:bg-black transition-all active:scale-95 flex items-center justify-center gap-3">
                                    <i class="fa-solid fa-lock"></i>
                                    <span>Update Security Protocol</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            `;
            app.i18n.apply();
        },

        renderDoctorWorkspace() {
            const p = app.currentPatient;
            if (!p) return this.renderDoctorDashboard();

            const mainView = document.getElementById('mainView');
            if (!mainView) return;

            mainView.innerHTML = `
                <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div class="flex items-center gap-6">
                            <button class="w-12 h-12 rounded-2xl bg-surface-100 flex items-center justify-center text-surface-600 hover:bg-primary-600 hover:text-white transition-all shadow-sm" onclick="app.ui.showView('dashboard')">
                                <i class="fa-solid fa-chevron-left"></i>
                            </button>
                            <div>
                                <h1 class="text-3xl font-black text-surface-900 tracking-tight">Clinical Workspace</h1>
                                <p class="text-surface-500 font-medium">Patient examination and prescription management.</p>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8" id="doctorWorkspaceGrid">
                        <!-- Left Panel: Communication and Prescription -->
                        <div class="lg:col-span-1 space-y-6">
                            <div class="glass-card p-8 border-t-4 border-t-primary-600 space-y-6">
                                <div class="w-20 h-20 bg-primary-50 rounded-3xl flex items-center justify-center text-primary-600 text-3xl font-black mx-auto">
                                    ${p.name.charAt(0).toUpperCase()}
                                </div>
                                <div class="text-center space-y-1">
                                    <h2 class="text-xl font-black text-surface-900">${p.name}</h2>
                                    <p class="text-xs font-black text-surface-400 uppercase tracking-widest">Digital Healthcare Record</p>
                                </div>
                                
                                <div class="space-y-4 pt-4">
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest">Quick Consultation</label>
                                        <div class="relative">
                                            <input type="text" id="doctorMsgInput" placeholder="Send clinical note..." class="w-full px-4 py-3 bg-surface-50 rounded-xl text-xs font-bold focus:ring-2 focus:ring-primary-600 transition-all outline-none">
                                            <button onclick="app.doctor.sendMsgToPatient()" class="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-primary-600 text-white rounded-lg flex items-center justify-center hover:bg-primary-700 transition-all">
                                                <i class="fa-solid fa-paper-plane text-[10px]"></i>
                                            </button>
                                        </div>
                                    </div>

                                    <button onclick="app.ui.renderMessages({ partnerId: 'p${p.id}', partnerName: '${p.name.replace(/'/g, "\\'")}' })" class="w-full py-3 bg-white border-2 border-primary-100 text-primary-600 rounded-xl font-black text-xs hover:bg-primary-50 transition-all">
                                        Open Full Secure Chat
                                    </button>
                                </div>
                            </div>

                            <div class="glass-card p-8 space-y-6">
                                <h2 class="text-lg font-black text-surface-900 flex items-center gap-3">
                                    <i class="fa-solid fa-file-signature text-secondary"></i>
                                    <span>E-Prescription</span>
                                </h2>
                                <div class="space-y-4">
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest">Medications & Directions</label>
                                        <textarea id="rxMeds" rows="4" class="w-full px-4 py-3 bg-surface-50 border border-surface-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-secondary transition-all outline-none" placeholder="Enter dosage, frequency..."></textarea>
                                    </div>
                                    
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-black text-surface-400 uppercase tracking-widest">Clinical Attachments</label>
                                        <div class="flex items-center gap-2">
                                            <input type="file" id="doctorRxFile" accept="image/*,.pdf" class="flex-1 text-[10px] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-[10px] file:font-black file:bg-surface-100 file:text-surface-600 hover:file:bg-surface-200">
                                            <button onclick="app.ui.showCamera(); app.doctor.activeCapture=true;" class="w-10 h-10 bg-surface-50 text-surface-600 rounded-xl flex items-center justify-center hover:bg-surface-100 transition-all">
                                                <i class="fa-solid fa-camera"></i>
                                            </button>
                                        </div>
                                    </div>

                                    <button onclick="app.doctor.prescribe()" class="w-full py-3 bg-secondary text-white rounded-xl font-black text-sm shadow-lg shadow-secondary/10 hover:brightness-110 transition-all active:scale-95">
                                        Submit Prescription
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- Right Panel: Clinical History -->
                        <div class="lg:col-span-2 space-y-8">
                             <div class="glass-card flex flex-col h-[700px]">
                                <div class="px-8 py-6 border-b border-surface-100 flex items-center justify-between bg-white rounded-t-3xl">
                                    <h2 class="text-xl font-black text-surface-900 flex items-center gap-3">
                                        <i class="fa-solid fa-clipboard-list text-primary-600"></i>
                                        <span>Medical Timeline</span>
                                    </h2>
                                    <div class="flex items-center gap-2 px-3 py-1 bg-success/10 text-success rounded-lg text-[10px] font-black uppercase tracking-widest">
                                        <span class="w-1.5 h-1.5 bg-success rounded-full animate-pulse"></span>
                                        Live Record
                                    </div>
                                </div>
                                <div id="patientHistoryContent" class="flex-1 overflow-y-auto p-8 bg-surface-50/20">
                                    <div class="h-full flex flex-col items-center justify-center text-surface-300 space-y-4">
                                        <div class="w-12 h-12 border-2 border-primary-100 border-t-primary-600 rounded-full animate-spin"></div>
                                        <p class="font-bold text-sm uppercase tracking-widest">Analyzing medical archives...</p>
                                    </div>
                                </div>
                            </div>

                            <div class="glass-card p-8 space-y-6">
                                <h3 class="text-lg font-black text-surface-900">Patient-Shared Documents</h3>
                                <div id="doctorDocumentsList" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div class="col-span-full py-8 text-center text-surface-300 border-2 border-dashed border-surface-100 rounded-3xl">
                                        <i class="fa-solid fa-folder-open text-2xl mb-2 opacity-50"></i>
                                        <p class="text-xs font-bold">No shared media found in this repository.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            app.i18n.apply();
            if (app.doctor.renderPatientHistory) {
                app.doctor.renderPatientHistory(p);
            }
        },

        renderChatView() {
            const mainView = document.getElementById('mainView');
            if (!mainView) return;
            mainView.innerHTML = `
                <div class="px-4 md:px-8 py-8 animate-fade-in">
                    <div id="messagingRoot"></div>
                </div>
            `;
            if (app.messaging && typeof app.messaging.renderView === 'function') {
                app.messaging.renderView('messagingRoot');
            } else {
                mainView.innerHTML = `
                    <div class="p-12 text-center text-surface-400 font-black">
                        <i class="fa-solid fa-comment-slash text-2xl mb-2"></i>
                        <p>Messaging Protocol Unavailable</p>
                    </div>
                `;
            }
        }
    },

    clinical: {
        handlePrescriptionFile(e) {
            const file = e.target.files[0];
            if (!file) return;
            // Handle file selection and preview if needed
        },
        async captureImage() {
            const video = document.getElementById('cameraVideo');
            const canvas = document.getElementById('cameraCanvas');
            const context = canvas.getContext('2d');
            
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            canvas.toBlob(async (blob) => {
                const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
                const formData = new FormData();
                formData.append('file', file);

                try {
                    const isDoc = app.user.activeRole === 'doctor';
                    
                    if (isDoc) {
                        const data = await app.apiUpload('/users/upload', formData);
                        await app.api('/api/clinical/prescribe', 'POST', { 
                            patientId: app.currentPatient.id, 
                            medications: "Doctor Camera Capture", 
                            notes: "Captured by doctor during session", 
                            fileUrl: data.url 
                        });
                    } else {
                        // Patients have their own endpoint that takes multipart/form-data directly
                        await app.apiUpload('/clinical/patient/upload', formData);
                    }
                    
                    app.ui.toast("Captured and Uploaded", "success");
                    app.ui.hideCamera();
                    // history view removed; no need to reload prescriptions here
                    if (!isDoc) app.patient.loadPrescriptions();
                } catch (err) {
                    console.error('[CAMERA] Upload error:', err);
                    app.ui.toast(err.message || 'Upload failed. Please try again.', 'error');
                }
            }, 'image/jpeg');
        }
    },

    patient: {
        async searchDoctor(queryVal) {
            const input = document.getElementById('doctorSearchInputInside');
            const name = queryVal !== undefined ? queryVal : (input ? input.value.trim() : '');
            try {
                const url = name ? `/api/users/doctors?q=${encodeURIComponent(name)}` : '/api/users/doctors';
                const doctors = await app.api(url);
                const resultsContainer = document.getElementById('doctorSearchResult');
                if (!resultsContainer) return;

                if (!doctors.length) {
                    resultsContainer.innerHTML = '<p class="text-muted">No doctors found matching your search.</p>';
                    return;
                }
                resultsContainer.innerHTML = doctors.map(d => `
                    <div class="glass-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4 hover:border-primary-200 transition-all stagger-1 shadow-sm">
                        <div class="flex items-center gap-4 w-full sm:w-auto">
                            <div class="w-12 h-12 bg-primary-50 rounded-2xl flex items-center justify-center text-primary-600 font-black text-lg">
                                ${(d.name || 'D').charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h4 class="font-black text-surface-900 leading-tight">${d.name}</h4>
                                <p class="text-[10px] font-black text-surface-400 uppercase tracking-widest mt-0.5">${d.specialization || 'General Practitioner'}</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-2 w-full sm:w-auto">
                            <button class="flex-1 sm:flex-none px-5 py-2.5 bg-primary-600 text-white rounded-xl font-black text-xs shadow-lg shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95 flex items-center justify-center gap-2" onclick="app.ui.showAptBooking({ doctorId: '${d.id}', doctorName: '${(d.name || '').replace(/'/g, '\\&apos;')}' })">
                                <i class="fa-solid fa-calendar-plus"></i>
                                <span>BOOK</span>
                            </button>
                            <button class="flex-1 sm:flex-none px-5 py-2.5 bg-surface-50 text-surface-700 border border-surface-200 rounded-xl font-black text-xs hover:bg-white hover:border-primary-500 hover:text-primary-600 transition-all flex items-center justify-center gap-2" onclick="app.ui.renderMessages({ partnerId: 'u${d.id}', partnerName: '${(d.name || '').replace(/'/g, '\\&apos;')}' })">
                                <i class="fa-solid fa-comments"></i>
                                <span>CHAT</span>
                            </button>
                        </div>
                    </div>
                `).join('');
            } catch (err) {
                console.error('Doctor search failed', err);
                app.ui.toast('Search error', 'error');
            }
        },
        async deletePrescriptionFile(prescriptionId) {
            if (!prescriptionId) return app.ui.toast('Invalid prescription', 'error');
            if (!confirm('Delete attached PDF? This cannot be undone.')) return;
            try {
                await app.api(`/clinical/prescriptions/${prescriptionId}/file`, 'DELETE');
                app.ui.toast('Prescription file removed successfully.', 'success');
                this.loadPrescriptions();
            } catch (err) {
                app.ui.toast(err.message || 'Failed to delete file', 'error');
            }
        },
        async applyForDoctor() {
            const fileInput = document.getElementById('doctorLicenseFile');
            if (!fileInput || !fileInput.files.length) return app.ui.toast("Select a file", "error");
            const formData = new FormData();
            formData.append('file', fileInput.files[0]);
            try {
                const data = await app.apiUpload('/users/upload', formData);
                await app.api('/api/apply', 'POST', { docUrl: data.url });
                app.ui.toast("Application submitted", "success");
                app.ui.renderPatientDashboard();
            } catch (err) {}
        },
        async confirmApt() {
            const type = document.getElementById('aptType').value;
            const docId = (type === 'private') ? document.getElementById('aptDocId').value : null;
            const hDocId = (type === 'hospital') ? document.getElementById('aptHDocId').value : null;
            const date = document.getElementById('aptDate').value;
            const time = document.getElementById('aptTime').value;

            if (!date || !time) return app.ui.toast("Select date and time", "error");
            if (!docId && !hDocId) return app.ui.toast("Select a doctor", "error");

            try {
                const body = { date, time };
                let endpoint = '/api/clinical/appointments';
                if (type === 'private') {
                    body.doctorId = docId;
                    endpoint = '/api/external/appointments';
                } else {
                    body.hospitalDoctorId = hDocId;
                    const hdoc = window.availableHospitalDoctorsForApt.find(d => String(d.id) === String(hDocId));
                    if (hdoc) body.hospitalId = hdoc.hospitalId;
                }

                await app.api(endpoint, 'POST', body);
                app.ui.toast("Booked!", "success");
                app.ui.renderAppointments();
            } catch (err) {
                app.ui.toast(err.message || "Booking failed", "error");
            }
        },
        async deleteAppointment(id, isExternal) {
            if (!confirm('Cancel this appointment?')) return;
            try {
                const endpoint = isExternal ? '/api/external/appointments' : '/api/clinical/appointments';
                await app.api(`${endpoint}/${id}`, 'DELETE');
                app.ui.toast('Appointment cancelled', 'success');
                app.ui.renderAppointments();
            } catch (err) {
                app.ui.toast(err.message || 'Failed to cancel', 'error');
            }
        },
        async exportToPDF(rxId) {
            try {
                const rx = await app.api(`/clinical/prescriptions/${rxId}`);
                const { jsPDF } = window.jspdf;
                const doc = new jsPDF({ unit: 'pt', format: 'a4' });

                // Set white background
                doc.setFillColor(255, 255, 255);
                doc.rect(0, 0, 595.28, 841.89, 'F');

                // Header with light blue background
                doc.setFillColor(240, 248, 255);
                doc.rect(0, 0, 595.28, 80, 'F');
                doc.setDrawColor(220, 230, 240);
                doc.line(0, 80, 595.28, 80);

                const leftX = 40;
                const rightX = 350;
                const topY = 20;

                // Doctor info (top left)
                doc.setFontSize(13);
                doc.setTextColor(26, 58, 82);
                doc.text(`Dr. ${rx.doctorName || ''}`, leftX, topY);
                doc.setFontSize(10);
                doc.setTextColor(102, 102, 102);
                if (rx.doctorPhone) doc.text(`Phone: ${rx.doctorPhone}`, leftX, topY + 18);
                if (rx.doctorAddress) doc.text(`${rx.doctorAddress}`, leftX, topY + 36);

                // Patient info (top right)
                const patientName = rx.patientName || (app.user && app.user.name ? app.user.name : 'Patient');
                const patientPhone = rx.patientPhone || '';
                doc.setFontSize(13);
                doc.setTextColor(26, 58, 82);
                doc.text(`Patient: ${patientName}`, rightX, topY);
                doc.setFontSize(10);
                doc.setTextColor(102, 102, 102);
                if (patientPhone) doc.text(`Phone: ${patientPhone}`, rightX, topY + 18);

                // Date
                doc.setFontSize(10);
                doc.setTextColor(102, 102, 102);
                doc.text(`Date: ${new Date(rx.date).toLocaleString()}`, leftX, 110);

                // Separator line with light blue
                doc.setDrawColor(224, 232, 240);
                doc.line(leftX, 120, 555, 120);

                // Medications section with light background
                doc.setFillColor(248, 250, 252);
                doc.rect(leftX - 5, 130, 520, 90, 'F');

                doc.setFontSize(13);
                doc.setTextColor(25, 118, 210);
                doc.text('Medications:', leftX, 150);
                doc.setFontSize(11);
                doc.setTextColor(32, 33, 36);
                const meds = rx.medications || '(no medications)';
                doc.text(meds, leftX, 170, { maxWidth: 500 });

                // Footer
                doc.setFontSize(9);
                doc.setTextColor(180, 184, 188);
                doc.text('© MedRecord - Professional Healthcare System', leftX, 800);

                doc.save(`Prescription_${rxId}.pdf`);
            } catch (err) {
                app.ui.toast("PDF Export failed", "error");
            }
        },
        async uploadPrescription() {
            const fileInput = document.getElementById('patientFileRx');
            if (!fileInput || !fileInput.files.length) return app.ui.toast("Select a file to upload", "error");
            const formData = new FormData();
            formData.append('file', fileInput.files[0]);
            // TODO: delete button next to PDF is added in loadPrescriptions when patient role is active.

            // Ensure token exists and is not expired before sending
            const token = localStorage.getItem('mr_token') || localStorage.getItem('token');
            if (!token) {
                app.ui.toast('Not authenticated. Please login.', 'error');
                return app.auth.logout();
            }
            if (app.auth.isTokenExpired(token)) {
                localStorage.removeItem('mr_token');
                localStorage.removeItem('token');
                app.ui.toast('Session expired. Please login again.', 'error');
                return app.auth.logout();
            }

            try {
                // Use explicit fetch to guarantee Authorization header is present
                const resp = await fetch((window.location.protocol === 'file:' ? 'http://127.0.0.1:3000' : '') + '/api/clinical/patient/upload', {
                    method: 'POST',
                    headers: {
                        'Authorization': 'Bearer ' + token
                    },
                    body: formData
                });

                if (!resp.ok) {
                    const data = await resp.json().catch(() => ({}));
                    throw new Error(data.msg || data.message || `Upload failed (${resp.status})`);
                }

                const rx = await resp.json();
                app.ui.toast("File uploaded", "success");
                this.loadPrescriptions();
                fileInput.value = '';
            } catch (err) {
                app.ui.toast(err.message || "Upload failed", "error");
            }
        },
        async loadPrescriptions() {
            try {
                const prescriptions = await app.api('/api/clinical/prescriptions');
                const container = document.getElementById('patientPrescriptionsList');
                if (!container) return;
                if (prescriptions.length === 0) {
                    container.innerHTML = `
                        <div class="py-12 text-center space-y-3">
                            <div class="w-16 h-16 bg-surface-50 rounded-full flex items-center justify-center mx-auto text-surface-200">
                                <i class="fa-solid fa-file-invoice text-3xl"></i>
                            </div>
                            <p class="text-surface-400 font-bold">${app.translations[app.lang].no_medical_records || 'No medical records found'}</p>
                        </div>
                    `;
                    return;
                }
                container.innerHTML = prescriptions.reverse().map(rx => `
                    <div class="glass-card p-5 space-y-4 hover:border-primary-200 transition-all stagger-1">
                        <div class="flex items-start justify-between">
                            <div class="space-y-1">
                                <h4 class="text-base font-black text-surface-900 leading-tight">${rx.medications || 'Medical Record'}</h4>
                                <div class="flex items-center gap-2 text-xs font-bold text-surface-400">
                                    <i class="fa-solid fa-calendar-day text-primary-500/70"></i>
                                    <span>${new Date(rx.date).toLocaleDateString(app.lang==='ar'?'ar-EG':'en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                </div>
                            </div>
                            <div class="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center text-primary-600">
                                <i class="fa-solid fa-file-medical"></i>
                            </div>
                        </div>
                        
                        ${rx.fileUrl ? `
                        <div class="p-3 bg-surface-50 rounded-xl flex items-center justify-between group cursor-pointer hover:bg-white border border-transparent hover:border-surface-100 transition-all" onclick="window.open('${rx.fileUrl}', '_blank')">
                            <div class="flex items-center gap-3">
                                <i class="fa-solid fa-paperclip text-surface-400 group-hover:text-primary-500"></i>
                                <span class="text-xs font-black text-surface-700">Digital Attachment</span>
                            </div>
                            <i class="fa-solid fa-external-link text-[10px] text-surface-300"></i>
                        </div>
                        ` : ''}

                        <div class="flex items-center gap-2 pt-2">
                             <button onclick="app.patient.exportToPDF('${rx.id}')" class="flex-1 flex items-center justify-center gap-2 py-2.5 bg-secondary/10 text-secondary rounded-xl text-xs font-black hover:bg-secondary hover:text-white transition-all">
                                <i class="fa-solid fa-download"></i>
                                <span>Export</span>
                            </button>
                            <button onclick="app.patient.deletePrescription('${rx.id}')" class="w-10 h-10 flex items-center justify-center bg-danger/10 text-danger rounded-xl hover:bg-danger hover:text-white transition-all" title="Delete">
                                <i class="fa-solid fa-trash-can text-sm"></i>
                            </button>
                            ${rx.fileUrl ? `
                            <button onclick="app.patient.deletePrescriptionFile('${rx.id}')" class="w-10 h-10 flex items-center justify-center bg-warning/10 text-warning rounded-xl hover:bg-warning hover:text-white transition-all" title="Remove Attachment">
                                <i class="fa-solid fa-file-circle-xmark text-sm"></i>
                            </button>
                            ` : ''}
                        </div>
                    </div>
                `).join('');
            } catch (err) {
                app.ui.toast('Failed to load prescriptions', 'error');
            }
        }
    },

    doctor: {
        async loadDashboardAppointments() {
            const container = document.getElementById('doctorBookedApts');
            if (!container) return;
            try {
                // Use Correct Endpoint for Private/External Doctors
                const appointments = await app.api('/api/external/appointments', 'GET');
                if (!appointments || appointments.length === 0) {
                    container.innerHTML = `
                        <div class="p-12 text-center space-y-4 flex-1 flex flex-col items-center justify-center">
                            <div class="w-16 h-16 bg-surface-50 rounded-full flex items-center justify-center text-surface-200">
                                <i class="fa-solid fa-calendar-xmark text-3xl"></i>
                            </div>
                            <p class="text-surface-400 font-bold">No upcoming appointments found.</p>
                        </div>
                    `;
                    return;
                }
                container.innerHTML = `
                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="bg-surface-50/50 border-b border-surface-100">
                                    <th class="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-surface-400">Patient</th>
                                    <th class="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-surface-400">Schedule</th>
                                    <th class="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-surface-400">Status</th>
                                    <th class="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-surface-400 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-surface-50">
                                ${appointments.map(a => `
                                    <tr class="hover:bg-primary-50/30 transition-colors group">
                                        <td class="px-6 py-4">
                                            <div class="flex items-center gap-3">
                                                <div class="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600 text-xs font-black">
                                                    ${(a.Patient ? a.Patient.name : (a.patientId?.name || 'P')).charAt(0).toUpperCase()}
                                                </div>
                                                <span class="text-sm font-bold text-surface-900">${a.Patient ? a.Patient.name : (a.patientId?.name || 'Unknown User')}</span>
                                            </div>
                                        </td>
                                        <td class="px-6 py-4">
                                            <div class="flex flex-col">
                                                <span class="text-sm font-bold text-surface-700">${new Date(a.date).toLocaleDateString(app.lang==='ar'?'ar-EG':'en-US', { day: 'numeric', month: 'short' })}</span>
                                                <span class="text-[10px] font-black text-primary-500 uppercase tracking-tighter">${a.time}</span>
                                            </div>
                                        </td>
                                        <td class="px-6 py-4">
                                            <span class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${a.status === 'pending' ? 'bg-warning/10 text-warning' : 'bg-success/10 text-success'}">
                                                ${a.status}
                                            </span>
                                        </td>
                                        <td class="px-6 py-4 text-right">
                                            <button class="bg-white border border-surface-200 text-surface-900 hover:border-primary-600 hover:text-primary-600 px-4 py-1.5 rounded-lg text-xs font-black transition-all shadow-sm active:scale-95" onclick="app.ui.showView('doctors'); setTimeout(() => { if(document.getElementById('patientSearchInputInside')) { document.getElementById('patientSearchInputInside').value='${a.patientId}'; app.doctor.searchPatient('${a.patientId}'); } }, 100)">
                                                Open File
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
            } catch (err) {
                console.error('Failed to load doctor appointments:', err);
                container.innerHTML = `<div class="p-8 text-center text-danger font-bold text-sm">Synchronization Error</div>`;
            }
        },

        // Clear patient display - removes patient data from view
        clearPatientDisplay() {
            const container = document.getElementById("patientDisplayContainer");
            if (container) {
                container.innerHTML = "";
            }
        },

        async searchPatient(queryVal) {
            const searchVal = queryVal || document.getElementById('patientSearchInputInside')?.value?.trim();
            if (!searchVal) {
                app.ui.toast('Please enter a National ID to search', 'error');
                return;
            }
            
            try {
                const response = await app.api(`/api/clinical/patient/lookup?nationalId=${encodeURIComponent(searchVal)}`, 'GET');
                
                if (!response || response.error || (Array.isArray(response) && response.length === 0)) {
                    app.ui.toast('Patient not found. Please check the National ID and try again.', 'error');
                    return;
                }

                // Handle both response shapes: { patient: {...} } or direct object/array
                let patient;
                if (response.patient) {
                    patient = response.patient;
                } else if (Array.isArray(response) && response[0]) {
                    patient = response[0];
                } else {
                    patient = response;
                }
                
                app.currentPatient = patient;
                // Preserve history if present
                if (response.history) app.currentPatient.history = response.history;
                
                app.ui.renderDoctorWorkspace();
                if (typeof app.renderPatientData === 'function') {
                    app.renderPatientData(app.currentPatient);
                }

            } catch (err) {
                console.error('Patient search failed:', err);
                let msg = 'Search failed. Please try again.';
                
                // Specific error handling
                if (err.message?.includes('404') || err.message?.includes('Not Found')) {
                    msg = 'Patient not found. Please verify the National ID format (14 digits starting with 2/3).';
                } else if (err.message?.includes('400') || err.message?.includes('Bad Request')) {
                    msg = 'Invalid National ID format. Must be exactly 14 digits.';
                } else if (err.message?.includes('503') || err.message?.includes('Service Unavailable')) {
                    msg = 'Server temporarily unavailable. Please refresh and try again.';
                } else if (err.message?.includes('401') || err.message?.includes('403')) {
                    msg = 'Session expired. Please login again.';
                    setTimeout(() => app.auth.logout(), 2000);
                }
                
                app.ui.toast(msg, 'error');
            }
        },
        async sendMsgToPatient() {
            const txt = document.getElementById('doctorMsgInput')?.value;
            if (!txt) return app.ui.toast('Enter a message', 'error');
            if (!app.currentPatient || !app.currentPatient.id) return app.ui.toast('No patient selected', 'error');
            try {
                await app.api('/api/messages', 'POST', { receiverId: app.currentPatient.id, content: txt });
                document.getElementById('doctorMsgInput').value = '';
                app.ui.toast('Message sent', 'success');
            } catch (err) {
                app.ui.toast('Send failed', 'error');
            }
        },
        async prescribe() {
            // ensure the doctor's account has been approved before submitting
            // allow bypass in devMode or when backend auto-approves doctors
            const bypass = (app.config && (app.config.devMode || app.config.autoApproveDoctors));
            if (app.user.verificationStatus !== 'approved' && !bypass) {
                app.ui.toast('Your doctor account is not approved yet.', 'error');
                return;
            }

            const meds = document.getElementById('rxMeds').value;
            const fileInput = document.getElementById('doctorRxFile');
            if (!meds) return app.ui.toast("Meds cannot be empty", "error");

            try {
                let resp;
                if (fileInput?.files.length) {
                    // send multipart with file directly
                    const formData = new FormData();
                    formData.append('file', fileInput.files[0]);
                    formData.append('patientId', app.currentPatient.id);
                    formData.append('medications', meds);
                    resp = await app.apiUpload('/clinical/prescribe', formData);
                } else {
                    resp = await app.api('/api/clinical/prescribe', 'POST', { patientId: app.currentPatient.id, medications: meds });
                }
                app.ui.toast(resp.msg || "Prescription sent successfully.", "success");
                // history removed; no longer refreshing doctor history
            } catch (err) {
                if (err.message) app.ui.toast(err.message, 'error');
            }
        },

        async renderPatientHistory(patient) {
            if (!patient) return;
            const panelContent = document.getElementById('patientHistoryContent');
            if (!panelContent) return;

            try {
                // Fetch or use existing history
                const patient_data = app.currentPatient;
                const history = patient_data.history || [];

                // Build HTML for medical history panel (NO PERSONAL INFO)
                let html = '';

                // Display Medical History ONLY
                if (history && history.length > 0) {
                    const prescriptions = history.filter(h => h.type === 'prescription' || h.medications);
                    const appointments = history.filter(h => h.type === 'appointment');

                    // Recent Prescriptions Section
                    if (prescriptions.length > 0) {
                        html += `
                            <div style="background: #ffffff; border-radius: 8px; padding: 12px; margin-bottom: 12px; border: 1px solid #e5e7eb;">
                                <div style="font-size: 13px; font-weight: 600; color: var(--primary); margin-bottom: 8px; display: flex; align-items: center;">
                                    <i class="fa-solid fa-prescription-bottle" style="margin-right: 6px;"></i>
                                    Recent Prescriptions
                                </div>
                                <div style="display: flex; flex-direction: column; gap: 8px;">
                        `;

                        const recentPrescriptions = prescriptions.slice(0, 3);
                        recentPrescriptions.forEach((rx, idx) => {
                            const rxDate = new Date(rx.date).toLocaleDateString();
                            html += `
                                <div style="border-left: 3px solid var(--primary); padding: 8px; background: #f9fafb; border-radius: 4px;">
                                    <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 2px;">${rxDate}</div>
                                    <div style="font-size: 12px; color: var(--text); font-weight: 500; word-break: break-word;">
                                        ${rx.medications ? rx.medications.substring(0, 50) + (rx.medications.length > 50 ? '...' : '') : '📄 Medical Document'}
                                    </div>
                                </div>
                            `;
                        });

                        html += `
                                </div>
                            </div>
                        `;
                    }

                    // Diagnosis & Appointments Section
                    if (appointments.length > 0) {
                        html += `
                            <div style="background: #ffffff; border-radius: 8px; padding: 12px; margin-bottom: 12px; border: 1px solid #e5e7eb;">
                                <div style="font-size: 13px; font-weight: 600; color: var(--primary); margin-bottom: 8px; display: flex; align-items: center;">
                                    <i class="fa-solid fa-stethoscope" style="margin-right: 6px;"></i>
                                    Diagnosis & Treatment
                                </div>
                                <div style="display: flex; flex-direction: column; gap: 8px;">
                        `;

                        const recentAppointments = appointments.slice(0, 3);
                        recentAppointments.forEach((apt, idx) => {
                            const aptDate = new Date(apt.date).toLocaleDateString();
                            html += `
                                <div style="border-left: 3px solid #10b981; padding: 8px; background: #f9fafb; border-radius: 4px;">
                                    <div style="font-size: 11px; color: var(--text-muted); margin-bottom: 2px;">${aptDate}</div>
                                    <div style="font-size: 12px; color: var(--text); font-weight: 500;">
                                        ${apt.diagnosis ? apt.diagnosis : app.translations[app.lang].medical_appointment || 'Medical Appointment'}
                                    </div>
                                </div>
                            `;
                        });

                        html += `
                                </div>
                            </div>
                        `;
                    }

                    // Medication History Timeline
                    if (history.length > 3) {
                        html += `
                            <div style="background: #ffffff; border-radius: 8px; padding: 12px; border: 1px solid #e5e7eb;">
                                <div style="font-size: 13px; font-weight: 600; color: var(--primary); margin-bottom: 8px; display: flex; align-items: center;">
                                    <i class="fa-solid fa-timeline" style="margin-right: 6px;"></i>
                                    Complete History
                                </div>
                                <div style="display: flex; flex-direction: column; gap: 6px; max-height: 200px; overflow-y: auto;">
                        `;

                        history.forEach((item, idx) => {
                            const itemDate = new Date(item.date).toLocaleDateString();
                            const icon = item.type === 'appointment' ? '📋' : '💊';
                            const label = item.type === 'appointment' ? 'Diagnosis' : 'Medication';
                            html += `
                                <div style="padding: 6px; background: #f9fafb; border-radius: 4px; border-left: 2px solid #dbeafe; font-size: 11px;">
                                    <div style="color: var(--text-muted);">${itemDate}</div>
                                    <div style="color: var(--text); font-weight: 500; word-break: break-word;">
                                        ${icon} ${label}
                                    </div>
                                </div>
                            `;
                        });

                        html += `
                                </div>
                            </div>
                        `;
                    }
                } else {
                    // No medical history
                    html += `
                        <div style="background: #ffffff; border-radius: 8px; padding: 20px; text-align: center; border: 1px solid #e5e7eb; color: var(--text-muted);">
                            <i class="fa-solid fa-inbox" style="font-size: 24px; opacity: 0.5; margin-bottom: 8px; display: block;"></i>
                            <p style="margin: 0; font-size: 12px;">No medical history records available</p>
                        </div>
                    `;
                }

                panelContent.innerHTML = html;
            } catch (err) {
                console.error('Error rendering patient history:', err);
                panelContent.innerHTML = `
                    <div style="text-align: center; padding: 20px; color: var(--text-muted);">
                        <i class="fa-solid fa-exclamation-triangle" style="font-size: 24px; opacity: 0.5; margin-bottom: 8px; display: block;"></i>
                        <p style="margin: 0; font-size: 12px;">Error loading medical history</p>
                    </div>
                `;
            }
        },

        async loadPrescriptions() {
            if (!app.currentPatient) return;
            try {
                // Use the lookup endpoint which provides combined history
                const data = await app.api(`/api/clinical/patient/lookup?nationalId=${encodeURIComponent(app.currentPatient.id)}`, 'GET', null);
                const visits = data.history || [];

                const presContainer = document.getElementById('doctorPrescriptionsList');
                if (presContainer) {
                    if (!visits.length) {
                        presContainer.innerHTML = `<p>${app.translations[app.lang].no_history || 'No history.'}</p>`;
                    } else {
                        presContainer.innerHTML = `
                            <div class="glass-card overflow-hidden shadow-2xl shadow-surface-900/5 border-t-4 border-t-primary-600">
                                <div class="overflow-x-auto">
                                    <table class="w-full text-left border-separate border-spacing-0">
                                        <thead>
                                            <tr class="text-[10px] font-black text-surface-400 uppercase tracking-widest bg-surface-50/30">
                                                <th class="px-6 py-4 border-b border-surface-100">Subject</th>
                                                <th class="px-6 py-4 border-b border-surface-100">Timeline</th>
                                                <th class="px-6 py-4 border-b border-surface-100">Diagnosis/Prescription</th>
                                                <th class="px-6 py-4 border-b border-surface-100 text-right">Interventions</th>
                                            </tr>
                                        </thead>
                                        <tbody class="divide-y divide-surface-100">
                                            ${visits.map(v => `
                                                <tr class="hover:bg-surface-50/50 transition-colors">
                                                    <td class="px-6 py-5">
                                                        <p class="font-black text-surface-900 text-sm">${v.patientName}</p>
                                                        <p class="text-[10px] text-surface-400 font-bold uppercase tracking-widest">PATIENT ID: ${v.patientId || '---'}</p>
                                                    </td>
                                                    <td class="px-6 py-5">
                                                        <p class="text-xs font-black text-surface-700">${new Date(v.date).toLocaleDateString()}</p>
                                                        <p class="text-[10px] text-surface-400 font-bold">${new Date(v.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                                    </td>
                                                    <td class="px-6 py-5 max-w-md">
                                                        <div class="space-y-2">
                                                            ${v.diagnosis ? `<p class="text-xs font-black text-primary-700 bg-primary-50 inline-block px-2 py-0.5 rounded-md uppercase tracking-tighter">${v.diagnosis}</p>` : ''}
                                                            <p class="text-xs font-bold text-surface-600 line-clamp-2">${v.medications || (v.fileUrl ? 'Attached Digital Asset' : 'Clinical evaluation recorded.')}</p>
                                                        </div>
                                                    </td>
                                                    <td class="px-6 py-5 text-right">
                                                        <div class="flex items-center justify-end gap-2">
                                                            <button class="w-10 h-10 bg-primary-50 text-primary-600 rounded-xl flex items-center justify-center hover:bg-primary-600 hover:text-white transition-all shadow-sm" onclick="event.stopPropagation(); app.ui.showView('messages'); app.messaging.openConversation('${app.currentPatient.id}')" title="Communicate">
                                                                <i class="fa-solid fa-comments"></i>
                                                            </button>
                                                            ${v.fileUrl ? `<a href="${v.fileUrl}" target="_blank" class="w-10 h-10 bg-secondary/10 text-secondary rounded-xl flex items-center justify-center hover:bg-secondary hover:text-white transition-all shadow-sm" title="View Attachment"><i class="fa-solid fa-file-pdf"></i></a>` : ''}
                                                            ${v.prescriptionId ? `<button class="w-10 h-10 bg-danger/10 text-danger rounded-xl flex items-center justify-center hover:bg-danger hover:text-white transition-all shadow-sm" onclick="app.doctor.deletePrescription('${v.prescriptionId}')" title="Archive Note"><i class="fa-solid fa-trash-can"></i></button>` : ''}
                                                        </div>
                                                    </td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        `;
                    }
                }
            } catch (err) {
                console.error('Failed to load patient history', err);
            }
        },

        async deletePrescription(prescriptionId) {
            if (!prescriptionId) return app.ui.toast('Invalid prescription', 'error');
            if (!confirm('Are you sure you want to delete this item?')) return;
            try {
                await app.api(`/clinical/prescriptions/${prescriptionId}`, 'DELETE');
                app.ui.toast('Prescription deleted successfully.', 'success');
                this.loadPrescriptions();
            } catch (err) {
                app.ui.toast(err.message || 'Failed to delete', 'error');
            }
        },

        async deletePrescriptionFile(prescriptionId) {
            if (!prescriptionId) return app.ui.toast('Invalid prescription', 'error');
            if (!confirm('Delete attached PDF? This cannot be undone.')) return;
            try {
                await app.api(`/clinical/prescriptions/${prescriptionId}/file`, 'DELETE');
                app.ui.toast('Prescription file removed successfully.', 'success');
                this.loadPrescriptions();
            } catch (err) {
                app.ui.toast(err.message || 'Failed to delete file', 'error');
            }
        },


    },

    messaging: {
        currentPartner: null,
        refreshHandle: null,
        conversations: [],

        renderView() {
            const main = document.getElementById('mainView');
            if (!main) return;
            main.innerHTML = `
                <div class="h-[calc(100vh-120px)] flex flex-col md:flex-row bg-white/50 backdrop-blur-xl rounded-3xl overflow-hidden border border-surface-200 shadow-2xl animate-fade-in mx-4 md:mx-0">
                    <!-- Conversations Sidebar -->
                    <div class="w-full md:w-80 border-r border-surface-100 flex flex-col bg-surface-50/30">
                        <div class="p-6 space-y-4">
                            <h2 class="text-xl font-black text-surface-900 leading-tight">Secure Inbox</h2>
                            <div class="relative group">
                                <i class="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary-600 transition-colors"></i>
                                <input type="text" id="partnerSearchInput" placeholder="Find contact..." onkeyup="app.messaging.searchPartners(event)" class="w-full pl-11 pr-4 py-3 bg-white border border-surface-200 rounded-2xl text-sm font-bold placeholder:text-surface-400 focus:ring-2 focus:ring-primary-600 transition-all outline-none">
                                <div id="partnerSearchResults" class="absolute top-full left-0 right-0 mt-2 bg-white border border-surface-100 rounded-2xl shadow-2xl z-50 max-h-64 overflow-y-auto hidden divide-y divide-surface-50"></div>
                            </div>
                        </div>
                        <div id="conversationsList" class="flex-1 overflow-y-auto px-3 pb-6 space-y-1">
                            <div class="p-8 text-center animate-pulse">
                                <div class="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                                <p class="text-xs font-black text-surface-400 uppercase tracking-widest">Sycing chats...</p>
                            </div>
                        </div>
                    </div>

                    <!-- Active Chat Area -->
                    <div class="flex-1 flex flex-col bg-white overflow-hidden">
                        <div id="chatHeader" class="px-6 py-4 border-b border-surface-100 flex items-center justify-between min-h-[80px]">
                            <div class="flex items-center gap-4">
                                <div class="w-12 h-12 bg-surface-50 rounded-2xl flex items-center justify-center text-surface-300">
                                    <i class="fa-solid fa-comments-medical text-xl"></i>
                                </div>
                                <p class="text-sm font-bold text-surface-400">Select a consultation to begin.</p>
                            </div>
                        </div>

                        <div id="messagesContainer" class="flex-1 overflow-y-auto p-6 space-y-6 bg-surface-50/20">
                            <div class="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                                <i class="fa-solid fa-shield-halved text-5xl text-surface-200"></i>
                                <div>
                                    <h3 class="font-black text-surface-900">End-to-End Encrypted</h3>
                                    <p class="text-xs font-bold text-surface-400">Clinical data is protected by HIPAA standard protocols.</p>
                                </div>
                            </div>
                        </div>

                        <div id="chatInputArea" class="hidden p-6 bg-white border-t border-surface-100">
                            <div class="relative flex items-center gap-3">
                                <input id="msgText" placeholder="Type clinical note or inquiry..." onkeypress="if(event.key==='Enter') app.messaging.send()" class="flex-1 px-6 py-4 bg-surface-50/50 border border-surface-200 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary-600 transition-all outline-none">
                                <button onclick="app.messaging.send()" class="w-14 h-14 bg-primary-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-primary-200 hover:bg-primary-700 transition-all active:scale-95 flex-none">
                                    <i class="fa-solid fa-paper-plane text-lg"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            this.loadConversations();
            if (this.currentPartner) {
                this.openConversation(this.currentPartner);
            }
        },
        async openConversation(partnerId, partnerName, partnerRole) {
            if (!partnerId) return;
            // Ensure partnerId is prefixed
            this.currentPartner = String(partnerId);
            if (!this.currentPartner.startsWith('u') && !this.currentPartner.startsWith('h')) {
                // Fallback prefixing if missing
                this.currentPartner = (partnerRole === 'hospital' ? 'h' : 'u') + this.currentPartner;
            }
            
            // Set header info
            const header = document.getElementById('chatHeader');
            if (header) {
                const name = partnerName || 'Conversation';
                const roleDisplay = partnerRole ? `<span class="badge small" style="margin-left:8px;">${partnerRole}</span> text` : '';
                header.innerHTML = `
                    <div style="display:flex; align-items:center;">
                        <div class="avatar-small" style="background:var(--primary); color:white; margin-right:10px; display:flex; align-items:center; justify-content:center; border-radius:50%; width:32px; height:32px;">${name.charAt(0)}</div>
                        <div>
                            <div style="font-weight:600;">${name}</div>
                            <div style="font-size:11px; color:var(--text-muted);">${partnerRole || ''}</div>
                        </div>
                    </div>
                `;
            }

            // Show input area
            const inputArea = document.getElementById('chatInputArea');
            if (inputArea) inputArea.classList.remove('hidden');

            // Highlight active conversation in sidebar
            document.querySelectorAll('.conversation-item').forEach(el => {
                el.classList.toggle('active', el.dataset.id === this.currentPartner);
            });

            await this.loadConversation();
            this.startAutoRefresh();
        },

        async loadConversations() {
            const list = document.getElementById('conversationsList');
            if (!list) return;
            try {
                let convs = [];
                if (app.user.activeRole === 'patient') {
                    const [hConvs, dConvs] = await Promise.all([
                        app.api('/api/messages/hospital/conversations').catch(()=>[]),
                        app.api('/api/messages/doctor/conversations').catch(()=>[])
                    ]);
                    convs = [...hConvs, ...dConvs].sort((a,b) => new Date(b.lastDate) - new Date(a.lastDate));
                } else if (app.user.activeRole === 'doctor') {
                    convs = await app.api('/api/messages/doctor/conversations');
                } else {
                    convs = await app.api('/api/messages/hospital/conversations');
                }
                
                this.conversations = convs;
                if (!convs.length) {
                    list.innerHTML = '<p class="text-muted" style="padding:20px; text-align:center;">No messages yet.</p>';
                    return;
                }
                list.innerHTML = convs.map(c => `
                    <div class="conversation-item ${this.currentPartner === c.partnerId ? 'active' : ''}" data-id="${c.partnerId}" onclick="app.messaging.openConversation('${c.partnerId}', '${c.partnerName}', '${c.partnerRole}')">
                        <div class="avatar-small" style="background:#eee;">${c.partnerName.charAt(0)}</div>
                        <div class="conversation-info">
                            <div class="conversation-top">
                                <span class="partner-name">${c.partnerName}</span>
                                <span class="last-date">${new Date(c.lastDate).toLocaleDateString()}</span>
                            </div>
                            <div class="last-message">${c.isMe ? 'You: ' : ''}${c.lastMessage}</div>
                        </div>
                    </div>
                `).join('');
            } catch (err) {
                list.innerHTML = '<p class="error">Error loading chats</p>';
            }
        },

        async searchPartners(e) {
            const q = e.target.value;
            const results = document.getElementById('partnerSearchResults');
            if (!q || q.length < 2) {
                results.classList.add('hidden');
                return;
            }
            try {
                const data = await app.api(`/api/messages/search?q=${encodeURIComponent(q)}`);
                if (data.length === 0) {
                    results.innerHTML = '<p style="padding:10px;">No results found</p>';
                } else {
                    results.innerHTML = data.map(p => `
                        <div class="search-result-item" onclick="app.messaging.startNewChat('${p.id}', '${p.name}', '${p.role}')">
                            <div style="font-weight:600;">${p.name}</div>
                            <div style="font-size:11px; color:var(--text-muted);">${p.role}</div>
                        </div>
                    `).join('');
                }
                results.classList.remove('hidden');
            } catch (err) {}
        },

        startNewChat(id, name, role) {
            document.getElementById('partnerSearchResults').classList.add('hidden');
            document.getElementById('partnerSearchInput').value = '';
            this.openConversation(id, name, role);
        },

        async loadConversation() {
            if (!this.currentPartner) return;
            try {
                const type = this.currentPartner.startsWith('u') ? 'doctor' : 'hospital';
                const msgs = await app.api(`/api/messages/${type}/${this.currentPartner}`);
                const container = document.getElementById('messagesContainer');
                if (!container) return;
                
                if (msgs.length === 0) {
                    container.innerHTML = '<p class="text-muted" style="text-align:center; padding:40px;">No messages here yet. Say hi!</p>';
                    return;
                }

                container.innerHTML = msgs.map(m => {
                    const myId = (app.user.activeRole === 'hospital' ? 'h' : 'u') + app.user.id;
                    const isMe = String(m.senderId) === myId || m.senderId === app.user.id;
                    return `
                        <div class="flex ${isMe ? 'justify-end' : 'justify-start'} animate-slide-up">
                            <div class="max-w-[80%] space-y-1">
                                <div class="px-5 py-3 rounded-2xl text-sm font-bold shadow-sm ${isMe ? 'bg-primary-600 text-white rounded-tr-none' : 'bg-white border border-surface-100 text-surface-900 rounded-tl-none'}">
                                    ${m.content}
                                </div>
                                <div class="px-1 text-[10px] font-black tracking-widest text-surface-400 uppercase ${isMe ? 'text-right' : 'text-left'}">
                                    ${new Date(m.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
                container.scrollTop = container.scrollHeight;
            } catch (err) {
                console.error('Failed to load conversation', err);
            }
        },
        async send() {
            const txt = document.getElementById('msgText')?.value;
            if (!txt || !this.currentPartner) return app.ui.toast('Open a conversation and enter a message', 'error');
            try {
                const type = this.currentPartner.startsWith('u') ? 'doctor' : 'hospital';
                await app.api(`/api/messages/${type}`, 'POST', { receiverId: this.currentPartner, content: txt });
                document.getElementById('msgText').value = '';
                await this.loadConversation();
                app.ui.toast('Message delivered', 'success');
            } catch (err) {
                app.ui.toast('Send failed', 'error');
            }
        },

        startAutoRefresh() {
            this.stopAutoRefresh();
            this.refreshHandle = setInterval(() => this.loadConversation(), 4000);
        },
        stopAutoRefresh() {
            if (this.refreshHandle) clearInterval(this.refreshHandle);
            this.refreshHandle = null;
        }
    },


    pharmacy: {
        async renderSearch() {
            const container = document.getElementById('pharmacySearchSection');
            if (!container) return;
            
            // Show loading state immediately
            container.innerHTML = `
                <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div class="space-y-1">
                            <h1 class="text-3xl font-black text-surface-900 tracking-tight" data-i18n="nav_pharmacy">Local Pharmacies</h1>
                            <p class="text-surface-500 font-medium">Find licensed pharmaceutical services near your location.</p>
                        </div>
                        <div class="flex-1 max-w-xl">
                            <div class="relative group">
                                <i class="fa-solid fa-search absolute left-5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-secondary transition-colors"></i>
                                <input type="text" id="pharmacySearch" placeholder="Search by name or street..." onkeyup="if(event.key==='Enter') app.pharmacy.searchPharmacies()" class="w-full pl-12 pr-4 py-4 bg-white border-2 border-surface-100 rounded-2xl text-sm font-bold shadow-sm focus:ring-4 focus:ring-secondary/10 focus:border-secondary transition-all outline-none">
                            </div>
                        </div>
                    </div>

                    <div id="pharmacyList" class="min-h-[400px]">
                        <div class="py-20 text-center animate-pulse space-y-4">
                            <i class="fa-solid fa-truck-medical text-4xl text-surface-100"></i>
                            <p class="text-surface-400 font-black uppercase tracking-widest text-xs">Locating nearby facilities...</p>
                        </div>
                    </div>
                </div>
            `;

            try {
                let pharmacies;
                try {
                    const pos = await app.geo.getPosition();
                    pharmacies = await app.api(`/pharmacies/nearby?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`, 'GET');
                } catch (_) {
                    pharmacies = await app.api('/pharmacies', 'GET');
                }
                
                // Refresh shell to add buttons once data is ready
                container.innerHTML = `
                    <div class="px-4 md:px-8 py-8 space-y-8 animate-fade-in max-w-7xl mx-auto">
                        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div class="space-y-1">
                                <h1 class="text-3xl font-black text-surface-900 tracking-tight" data-i18n="nav_pharmacy">Local Pharmacies</h1>
                                <p class="text-surface-500 font-medium">Find licensed pharmaceutical services near your location.</p>
                            </div>
                            
                            <div class="flex-1 max-w-xl">
                                <div class="relative group">
                                    <i class="fa-solid fa-search absolute left-5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-secondary transition-colors"></i>
                                    <input type="text" id="pharmacySearch" placeholder="Search by name or street..." onkeyup="if(event.key==='Enter') app.pharmacy.searchPharmacies()" class="w-full pl-12 pr-4 py-4 bg-white border-2 border-surface-100 rounded-2xl text-sm font-bold shadow-sm focus:ring-4 focus:ring-secondary/10 focus:border-secondary transition-all outline-none">
                                </div>
                            </div>
                        </div>

                        <div class="flex flex-wrap gap-3">
                            <button onclick="app.pharmacy.searchPharmacies()" class="px-8 py-3 bg-secondary text-white rounded-xl font-black shadow-lg shadow-secondary/20 hover:brightness-110 transition-all active:scale-95 flex items-center gap-2 text-sm">
                                <i class="fa-solid fa-location-crosshairs"></i>
                                <span>Find Nearest</span>
                            </button>
                        </div>

                        <div id="pharmacyList" class="min-h-[400px]"></div>
                        <!-- Pharmacy Map Container -->
                        <div id="pharmacyMap" class="h-[400px] mt-8 rounded-3xl overflow-hidden border-2 border-surface-100 shadow-sm z-10">
                            <div class="h-full flex flex-col items-center justify-center text-surface-400 gap-3 bg-surface-50 animate-pulse">
                                <i class="fa-solid fa-map-location-dot text-3xl"></i>
                                <p class="font-bold text-xs uppercase tracking-widest">Initializing Map...</p>
                            </div>
                        </div>
                    </div>
                `;
                this.displayPharmacies(pharmacies);
            } catch (err) {
                if (container) {
                    container.innerHTML = `
                        <div class="p-12 text-center text-danger font-black">
                            <i class="fa-solid fa-triangle-exclamation text-2xl mb-2"></i>
                            <p>Network Error: Unable to fetch pharmacy data.</p>
                        </div>
                    `;
                }
            }
        },
        // Called from UI: Use device geolocation to populate nearby pharmacies
        async useLocation() {
            try {
                const pos = await app.geo.getPosition();
                const pharmacies = await app.api(`/pharmacies/nearby?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`, 'GET');
                this.displayPharmacies(pharmacies);
            } catch (err) {
                app.ui.toast('Unable to retrieve location or nearby pharmacies', 'error');
            }
        },
        // Alias used by index.html button (keeps backward compatibility)
        async search() {
            return this.searchPharmacies();
        },
        async searchPharmacies() {
            const query = document.getElementById('pharmacySearch')?.value || '';
            try {
                let pharmacies;
                try {
                    const pos = await app.geo.getPosition();
                    pharmacies = await app.api(`/pharmacies/nearby?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`, 'GET');
                } catch (err) {
                    pharmacies = await app.api('/pharmacies', 'GET');
                }

                const filtered = pharmacies.filter(p => 
                    p.name.toLowerCase().includes(query.toLowerCase()) ||
                    p.address.toLowerCase().includes(query.toLowerCase()) ||
                    p.city.toLowerCase().includes(query.toLowerCase())
                );
                this.displayPharmacies(filtered);
            } catch (err) {
                app.ui.toast('Search failed', 'error');
            }
        },
        displayPharmacies(pharmacies) {
            const list = document.getElementById('pharmacyList');
            if (!list) return;
            
            // Store for map access
            this.currentPharmacies = pharmacies;
            
            if (pharmacies.length === 0) {
                const msg = app.translations[app.lang].no_pharmacies || 'No pharmacies found';
                list.innerHTML = `
                    <div class="py-12 text-center text-surface-400 bg-surface-50 rounded-3xl animate-fade-in">
                        <i class="fa-solid fa-store-slash text-3xl mb-3 block"></i>
                        <p class="font-bold">${msg}</p>
                    </div>
                `;
                return;
            }
            
            list.innerHTML = `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
                    ${pharmacies.map(p => `
                        <div class="glass-card p-5 space-y-4 hover:border-primary-200 transition-all group">
                            <div class="flex items-start justify-between">
                                <div class="space-y-1">
                                    <h4 class="text-base font-black text-surface-900 group-hover:text-primary-600 transition-colors">${p.name}${(p.distance !== undefined && p.distance !== null) ? ` <span class="text-xs font-bold text-primary-500">• ${p.distance} km</span>` : ''}</h4>
                                    <div class="flex items-center gap-2 text-xs font-semibold text-surface-500">
                                        <i class="fa-solid fa-map-marker-alt text-danger/70"></i>
                                        <span>${p.city}</span>
                                    </div>
                                </div>
                                <div class="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center text-primary-600 group-hover:bg-primary-600 group-hover:text-white transition-all">
                                    <i class="fa-solid fa-prescription-bottle-medical text-lg"></i>
                                </div>
                            </div>
                            
                            <div class="space-y-2">
                                <div class="flex items-center gap-3 text-xs font-bold text-surface-600">
                                    <i class="fa-solid fa-location-arrow w-4 text-surface-300"></i>
                                    <span class="line-clamp-1">${p.address}</span>
                                </div>
                                <div class="flex items-center gap-3 text-xs font-bold text-surface-600">
                                    <i class="fa-solid fa-phone w-4 text-surface-300"></i>
                                    <a href="tel:${p.phone}" class="hover:text-primary-600 transition-colors">${p.phone}</a>
                                </div>
                            </div>

                            <button onclick="window.open('https://maps.google.com/maps/search/${encodeURIComponent(p.name + ' ' + p.address)}')" class="w-full flex items-center justify-center gap-2 py-3 bg-secondary/10 text-secondary rounded-xl text-xs font-black hover:bg-secondary hover:text-white transition-all shadow-sm active:scale-95">
                                <i class="fa-solid fa-directions"></i>
                                <span>${app.translations[app.lang].get_directions || 'Get Directions'}</span>
                            </button>
                        </div>
                    `).join('')}
                </div>
            `;
        }
    },

    i18n: {
        // expose translation keys for pharmacy settings if needed
        // (no changes here yet)

        init() {
            const saved = localStorage.getItem('mr_lang');
            if (saved) app.lang = saved;
            this.apply();
        },
        switchLang() {
            app.lang = app.lang === 'en' ? 'ar' : 'en';
            localStorage.setItem('mr_lang', app.lang);
            this.apply();
            // Re-render current view without full reload
            if (app.user) {
                app.ui.updateNav(app.currentView || 'dashboard');
            }
        },
        toggle() {
            this.switchLang();
        },
        apply() {
            document.documentElement.setAttribute('dir', app.lang === 'ar' ? 'rtl' : 'ltr');
            document.documentElement.setAttribute('lang', app.lang);
            document.querySelectorAll('[data-i18n]').forEach(el => {
                const key = el.getAttribute('data-i18n');
                if (app.translations[app.lang][key]) el.textContent = app.translations[app.lang][key];
            });
            const input = document.getElementById('langText');
            if (input) input.textContent = app.translations[app.lang].lang_name;
        }
    },

    admin: {
        async approve(id) {
            try {
                await app.api(`/admin/applications/${id}`, 'PUT', { status: 'approved' });
                app.ui.toast("Approved", "success");
                app.ui.renderAdminPanel();
            } catch (err) {}
        },
        async reject(id) {
            try {
                await app.api(`/admin/applications/${id}`, 'PUT', { status: 'rejected' });
                app.ui.toast("Rejected", "info");
                app.ui.renderAdminPanel();
            } catch (err) {}
        }
    },

    // ════════════════════════════════════════════════════════════════
    // FAMILY MEMBER MANAGEMENT
    // ════════════════════════════════════════════════════════════════
    family: {
        async loadFamilyMembers() {
            try {
                const members = await app.api('/api/family', 'GET');
                const container = document.getElementById('familyMembersContainer');
                if (!container) return;

                if (!members || members.length === 0) {
                    container.innerHTML = `
                        <div style="text-align: center; padding: 30px; color: var(--text-muted);">
                            <i class="fa-solid fa-people-group" style="font-size: 40px; margin-bottom: 10px; opacity: 0.5;"></i>
                            <p>No family members added yet.</p>
                            <button class="btn primary-btn small" onclick="app.ui.showAddFamilyMemberForm()" style="margin-top: 15px;">
                                <i class="fa-solid fa-person-plus"></i> Add Family Member
                            </button>
                        </div>
                    `;
                    return;
                }

                let html = '<div style="display: flex; flex-direction: column; gap: 12px;">';
                
                members.forEach(member => {
                    const relationshipLabel = {
                        spouse: 'Spouse',
                        son: 'Son',
                        daughter: 'Daughter',
                        parent: 'Parent',
                        sibling: 'Sibling',
                        dependent: 'Dependent',
                        other: 'Other'
                    }[member.relationship] || member.relationship;

                    html += `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: var(--bg-hover); border-radius: var(--radius);">
                            <div style="flex: 1;">
                                <strong style="display: block; margin-bottom: 4px;">${member.fullName}</strong>
                                <small style="color: var(--text-muted);">
                                    ${relationshipLabel} • Age: ${member.age} • Gender: ${member.gender === 'male' ? '♂ Male' : member.gender === 'female' ? '♀ Female' : 'Other'}
                                </small>
                            </div>
                            <div style="display: flex; gap: 8px;">
                                <button class="btn icon-btn small" onclick="app.ui.showEditFamilyMemberForm('${member.id}', JSON.parse('${JSON.stringify(member).replace(/'/g, "\\'")}'))" title="Edit">
                                    <i class="fa-solid fa-pen"></i>
                                </button>
                                <button class="btn icon-btn small" onclick="app.family.deleteFamilyMember('${member.id}')" title="Delete" style="color: var(--danger);">
                                    <i class="fa-solid fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    `;
                });
                
                html += '</div>';
                container.innerHTML = html;
            } catch (err) {
                const container = document.getElementById('familyMembersContainer');
                if (container) {
                    container.innerHTML = '<p style="color: var(--text-muted); text-align: center;">Error loading family members</p>';
                }
            }
        },

        async saveFamilyMember(e) {
            e.preventDefault();

            const fullName = document.getElementById('familyFullName').value.trim();
            const age = document.getElementById('familyAge').value;
            const dob = document.getElementById('familyDOB').value;
            const gender = document.getElementById('familyGender').value;
            const relationship = document.getElementById('familyRelationship').value;
            const nationalId = document.getElementById('familyNationalId').value.trim();
            const bloodType = document.getElementById('familyBloodType').value;
            const allergiesStr = document.getElementById('familyAllergies').value;
            const conditionsStr = document.getElementById('familyConditions').value;
            const medicationsStr = document.getElementById('familyMedications').value;
            const medicalNotes = document.getElementById('familyNotes').value;

            // ════════════════════════════════════════════════════════════════
            // FRONTEND VALIDATION
            // ════════════════════════════════════════════════════════════════

            // Full Name
            const nameVal = app.validators.name(fullName, 'Family member name');
            if (!nameVal.valid) {
                app.ui.toast(nameVal.message, 'error');
                return;
            }

            // Age or DOB (at least one required)
            let memberAge = null;
            let memberDOB = null;

            if (age) {
                const ageVal = app.validators.age(age);
                if (!ageVal.valid) {
                    app.ui.toast(ageVal.message, 'error');
                    return;
                }
                memberAge = ageVal.value;
            } else if (dob) {
                const dobVal = app.validators.dateOfBirth(dob);
                if (!dobVal.valid) {
                    app.ui.toast(dobVal.message, 'error');
                    return;
                }
                memberDOB = dobVal.value;
            } else {
                app.ui.toast('Please provide either age or date of birth', 'error');
                return;
            }

            // Gender
            const genderVal = app.validators.gender(gender);
            if (!genderVal.valid) {
                app.ui.toast(genderVal.message, 'error');
                return;
            }

            // Relationship
            const relVal = app.validators.relationship(relationship);
            if (!relVal.valid) {
                app.ui.toast(relVal.message, 'error');
                return;
            }

            // National ID (if provided)
            if (nationalId) {
                const idVal = app.validators.nationalId(nationalId);
                if (!idVal.valid) {
                    app.ui.toast(`Family member national ID: ${idVal.message.toLowerCase()}`, 'error');
                    return;
                }
            }

            // ════════════════════════════════════════════════════════════════
            // SEND TO BACKEND
            // ════════════════════════════════════════════════════════════════

            try {
                const body = {
                    fullName: nameVal.value,
                    age: memberAge,
                    dateOfBirth: memberDOB,
                    gender: genderVal.value,
                    relationship: relVal.value,
                    nationalId: nationalId || null,
                    bloodType: bloodType || null,
                    allergies: allergiesStr ? allergiesStr.split(',').map(s => s.trim()).filter(s => s) : [],
                    chronicConditions: conditionsStr ? conditionsStr.split(',').map(s => s.trim()).filter(s => s) : [],
                    medications: medicationsStr ? medicationsStr.split(',').map(s => s.trim()).filter(s => s) : [],
                    medicalNotes: medicalNotes || null
                };

                let url = '/family';
                let method = 'POST';
                let successMsg = 'Family member added successfully';

                // If editing
                if (app.currentFamilyMemberId) {
                    url = `/family/${app.currentFamilyMemberId}`;
                    method = 'PUT';
                    successMsg = 'Family member updated successfully';
                }

                await app.api(url, method, body);
                app.ui.toast(successMsg, 'success');
                app.ui.hideFamilyMemberForm();
                app.family.loadFamilyMembers();
            } catch (err) {
                app.ui.toast(err.message || 'Error saving family member', 'error');
            }
        },

        async deleteFamilyMember(memberId) {
            if (!confirm('Are you sure you want to delete this family member?')) return;

            try {
                await app.api(`/family/${memberId}`, 'DELETE');
                app.ui.toast('Family member deleted', 'success');
                app.family.loadFamilyMembers();
            } catch (err) {
                app.ui.toast(err.message || 'Error deleting family member', 'error');
            }
        }
    },

    hospital: {
        showAddDoctorForm() {
            const container = document.getElementById('hospitalDoctorFormContainer');
            if (container) container.classList.remove('hidden');
        },
        hideAddDoctorForm() {
            const container = document.getElementById('hospitalDoctorFormContainer');
            if (container) container.classList.add('hidden');
        },
        addScheduleRow() {
            const container = document.getElementById('hdocScheduleItems');
            if (!container) return;
            const row = document.createElement('div');
            row.className = 'schedule-row';
            row.style.cssText = 'display:flex; gap:10px; align-items:center;';
            row.innerHTML = `
                <select class="form-select sched-day" style="flex:1;">
                    <option value="Monday">Monday</option>
                    <option value="Tuesday">Tuesday</option>
                    <option value="Wednesday">Wednesday</option>
                    <option value="Thursday">Thursday</option>
                    <option value="Friday">Friday</option>
                    <option value="Saturday">Saturday</option>
                    <option value="Sunday">Sunday</option>
                </select>
                <input type="text" class="form-select sched-slots" placeholder="e.g. 09:00, 10:00, 14:00" style="flex:2;">
                <button type="button" class="btn icon-btn text-danger" onclick="this.parentElement.remove()"><i class="fa-solid fa-trash"></i></button>
            `;
            container.appendChild(row);
        },
        async submitAddDoctor(e) {
            e.preventDefault();
            const name = document.getElementById('hdocName').value.trim();
            const specialization = document.getElementById('hdocSpecialization').value;
            const rows = document.querySelectorAll('.schedule-row');
            const schedule = Array.from(rows).map(row => ({
                day: row.querySelector('.sched-day').value,
                slots: row.querySelector('.sched-slots').value.split(',').map(s => s.trim()).filter(s => s)
            }));

            try {
                await app.api('/api/hospital/doctor', 'POST', { name, specialization, schedule });
                app.ui.toast("Doctor added", "success");
                this.hideAddDoctorForm();
                this.loadDoctors();
            } catch (err) {
                app.ui.toast(err.message || "Failed to add doctor", "error");
            }
        },
        async loadDoctors() {
            try {
                const doctors = await app.api('/api/hospital/doctor');
                const list = document.getElementById('hospitalDoctorList');
                if (!list) return;
                list.innerHTML = doctors.length ? doctors.map(d => {
                    // Normalize schedule: may be null, {days,slots} object, or [{day,slots}] array
                    const schedArr = Array.isArray(d.schedule) ? d.schedule : [];
                    const schedHtml = schedArr.length
                        ? schedArr.map(s => `<div><strong>${s.day || ''}:</strong> ${Array.isArray(s.slots) ? s.slots.join(', ') : (s.slots || '')}</div>`).join('')
                        : '<span style="color:var(--text-muted);font-size:11px;">No schedule set</span>';
                    return `
                    <div class="card stagger-1">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                            <div>
                                <h3 style="margin:0; border:none; padding:0;">${d.name}</h3>
                                <div class="status-badge" style="background:var(--primary-light); color:var(--primary); font-size:12px; margin-top:5px;">${d.specialization}</div>
                                <div class="mt-2">
                                    <small class="text-muted">Schedule:</small>
                                    <div style="font-size:12px;">
                                        ${schedHtml}
                                    </div>
                                </div>
                            </div>
                            <button class="btn icon-btn text-danger" onclick="app.hospital.deleteDoctor('${d.id}')"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>
                `; }).join('') : '<p class="text-muted col-span-2">No doctors added yet.</p>';
            } catch (err) {
                console.error(err);
            }
        },
        async loadDashboardData() {
            this.loadRecentAppointments();
            try {
                const doctors = await app.api('/api/hospital/doctor');
                const list = document.getElementById('hospitalDashboardDoctors');
                if (!list) return;
                list.innerHTML = doctors.length ? doctors.map(d => {
                    // Normalize schedule array safely
                    const schedArr = Array.isArray(d.schedule) ? d.schedule : [];
                    const firstDay = schedArr.length ? (schedArr[0].day || 'Scheduled') : 'No schedule';
                    return `
                    <div class="mb-3 pb-2" style="border-bottom: 1px solid var(--surface-2); display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <div style="font-weight: 600;">${d.name}</div>
                            <div style="font-size: 12px; color: var(--primary);">${d.specialization}</div>
                        </div>
                        <div style="font-size: 11px; color: var(--text-muted); text-align: right;">
                            ${firstDay}
                        </div>
                    </div>
                `;
                }).join('') : '<p class="text-muted">No doctors added yet.</p>';
            } catch (err) {
                console.error(err);
            }
        },
        async deleteDoctor(id) {
            if (!confirm("Are you sure?")) return;
            try {
                await app.api(`/api/hospital/doctor/${id}`, 'DELETE');
                app.ui.toast("Doctor removed", "info");
                this.loadDoctors();
            } catch (err) {
                app.ui.toast(err.message || "Delete failed", "error");
            }
        },
        async loadRecentAppointments() {
             try {
                const apts = await app.api('/api/clinical/appointments');
                const list = document.getElementById('hospitalRecentApts');
                if (!list) return;
                list.innerHTML = apts.length ? apts.map(a => `
                    <div class="card">
                        <div style="font-weight:700;">${a.patientId?.name || 'Patient'}</div>
                        <div class="text-muted" style="font-size:13px;">
                            with ${a.hospitalDoctorId?.name || 'Unknown'} <br>
                            ${new Date(a.date).toLocaleDateString()} at ${a.time}
                        </div>
                        <div class="mt-2"><span class="status-badge approved">${a.status}</span></div>
                    </div>
                `).join('') : '<p class="text-muted">No appointments found.</p>';
            } catch (err) {}
        },
        async updateProfile(e) {
            e.preventDefault();
            const body = {
                name: document.getElementById('hprofName').value,
                location: document.getElementById('hprofLocation').value,
                governorate: document.getElementById('hprofGovernorate').value,
                contactPhone: document.getElementById('hprofPhone').value,
                contactEmail: document.getElementById('hprofEmail').value
            };
            try {
                await app.api('/api/hospital/profile', 'PUT', body);
                app.ui.toast("Profile updated", "success");
                // Update local app.user if needed
                Object.assign(app.user, body);
            } catch (err) {
                app.ui.toast(err.message, "error");
            }
        },
        async updateSettings(e) {
            e.preventDefault();
            const password = document.getElementById('hsetNewPassword').value;
            const confirm = document.getElementById('hsetConfirmPassword').value;
            if (password !== confirm) return app.ui.toast("Passwords do not match", "error");
            try {
                await app.api('/api/hospital/settings', 'PUT', { password });
                app.ui.toast("Password updated", "success");
                document.getElementById('hsetNewPassword').value = '';
                document.getElementById('hsetConfirmPassword').value = '';
            } catch (err) {
                app.ui.toast(err.message, "error");
            }
        }
    }
};

// Ensure specializations init runs after DOM is ready
document.addEventListener("DOMContentLoaded", function () {
    try {
        if (window.app && typeof window.app.initSpecializations === 'function') {
            window.app.initSpecializations();
        }
    } catch (e) { /* ignore */ }
});

document.addEventListener('DOMContentLoaded', () => {
    // init routines
    window.app.i18n.init();
    window.app.auth.init();

    // Restore sidebar state for desktop
    const sidebar = document.getElementById('sidebar');
    const isCollapsed = localStorage.getItem('sidebar_collapsed') === 'true';
    if (sidebar && isCollapsed && window.innerWidth >= 1024) {
        sidebar.classList.add('sidebar-collapsed');
    }

    // Responsive sidebar resize handler
    window.addEventListener('resize', () => {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (window.innerWidth >= 1024) {
            // Scaling to Desktop: Clean up mobile states
            if (overlay) overlay.classList.add('hidden');
            document.body.style.overflow = '';
            if (sidebar) {
                sidebar.classList.remove('-translate-x-full');
                sidebar.classList.add('translate-x-0');
                // Restore saved desktop state
                if (localStorage.getItem('sidebar_collapsed') === 'true') {
                    sidebar.classList.add('sidebar-collapsed');
                }
            }
        } else {
            // Scaling to Mobile: Clean up desktop states
            if (sidebar) {
                sidebar.classList.remove('sidebar-collapsed');
                sidebar.classList.add('-translate-x-full');
                sidebar.classList.remove('translate-x-0');
            }
            if (overlay) overlay.classList.add('hidden');
            document.body.style.overflow = '';
        }
    });

    // sanity check for the common `app is not defined` error
    if (typeof window.app !== 'undefined') {
        console.log('App is defined at DOMContentLoaded');
    } else {
        console.error('App is undefined at DOMContentLoaded');
    }
});

// ===== SYSTEM DIAGNOSTIC TOOL =====

window.app.debug = {};

// ════════════════════════════════════════════════════════════════
// PHARMACY MAP MODULE (Independent)
// ════════════════════════════════════════════════════════════════
function initPharmacyMap() {
    const mapContainer = document.getElementById('pharmacyMap');
    if (!mapContainer) return;

    if (!navigator.geolocation) {
        mapContainer.innerHTML = '<div class="h-full flex items-center justify-center text-surface-500 font-bold p-8 text-center italic">Geolocation is not supported by your browser.</div>';
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const { latitude, longitude } = position.coords;
            try {
                if (typeof L === 'undefined') {
                    mapContainer.innerHTML = '<div class="h-full flex items-center justify-center text-surface-500 font-bold p-8 text-center italic">Map library failed to load.</div>';
                    return;
                }
                mapContainer.innerHTML = '';
                const map = L.map('pharmacyMap', {
                    zoomControl: true,
                    scrollWheelZoom: false
                }).setView([latitude, longitude], 13);

                L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
                    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
                    subdomains: 'abcd',
                    maxZoom: 20
                }).addTo(map);

                const userIcon = L.divIcon({
                    html: '<div class="w-4 h-4 bg-primary-600 rounded-full border-2 border-white shadow-lg animate-pulse ring-4 ring-primary-500/20"></div>',
                    className: '',
                    iconSize: [16, 16]
                });

                L.marker([latitude, longitude], { icon: userIcon }).addTo(map)
                    .bindPopup('<strong class="text-primary-600">You are here</strong>', { closeButton: false })
                    .openPopup();

                if (window.app && window.app.pharmacy && window.app.pharmacy.currentPharmacies) {
                    window.app.pharmacy.currentPharmacies.forEach(p => {
                        const pLat = p.lat || (latitude + (Math.random() - 0.5) * 0.05);
                        const pLng = p.lng || (longitude + (Math.random() - 0.5) * 0.05);

                        L.marker([pLat, pLng]).addTo(map)
                            .bindPopup(`
                                <div class="p-1 space-y-1">
                                    <h5 class="font-black text-surface-900">${p.name}</h5>
                                    <p class="text-[10px] text-surface-500 leading-tight">${p.address}</p>
                                    <div class="pt-1">
                                        <button onclick="window.open('https://maps.google.com/maps/search/${encodeURIComponent(p.name + ' ' + p.address)}')" class="text-[10px] font-bold text-primary-600 hover:underline">Get Directions</button>
                                    </div>
                                </div>
                            `);
                    });
                }
            } catch (err) {
                console.error('Pharmacy Map initialization failed:', err);
                mapContainer.innerHTML = '<div class="h-full flex items-center justify-center text-danger font-bold p-8 text-center italic">Failed to initialize map display.</div>';
            }
        },
        (error) => {
            let msg = 'Unable to retrieve your location for the map.';
            if (error.code === error.PERMISSION_DENIED) {
                msg = 'Location access denied. Please enable it to view nearby pharmacies on the map.';
            }
            mapContainer.innerHTML = `<div class="h-full flex flex-col items-center justify-center p-8 text-center space-y-4 bg-surface-50">
                <i class="fa-solid fa-location-dot text-danger/30 text-4xl"></i>
                <p class="text-surface-500 font-bold max-w-xs leading-relaxed italic text-sm">${msg}</p>
            </div>`;
        },
        { timeout: 10000 }
    );
}
window.initPharmacyMap = initPharmacyMap;

window.app.debug.run = async function () {

    console.log("========== SYSTEM DIAGNOSTIC START ==========");

    // 1️⃣ Check global app initialization
    console.log("App object exists:", typeof window.app !== "undefined");

    // 2️⃣ Check authentication object
    console.log("Auth initialized:", typeof window.app.auth !== "undefined");

    // 3️⃣ Check token existence
    const token = localStorage.getItem("token");
    console.log("Token exists:", !!token);

    // 4️⃣ Check user role
    const role = localStorage.getItem("userRole");
    console.log("User role:", role);

    // 5️⃣ Test API connectivity
    try {
        const response = await fetch("/api/specializations", {
            method: "GET",
            headers: token ? { "Authorization": "Bearer " + token } : {}
        });

        console.log("API status code:", response.status);
    } catch (error) {
        console.error("API connection failed:", error);
    }

    // 6️⃣ Check all buttons
    const buttons = document.querySelectorAll("button");
    console.log("Total buttons detected:", buttons.length);

    buttons.forEach((btn, index) => {
        console.log("Button", index + 1, "Text:", btn.innerText);
    });

    console.log("========== SYSTEM DIAGNOSTIC END ==========");
};

// fallback helper to avoid 'not a function' errors
if (!window.app) window.app = {};
window.app.patient = window.app.patient || {};
if (typeof window.app.patient.deletePrescription !== 'function') {
    window.app.patient.deletePrescription = async function(id) {
        try {
            await app.api(`/clinical/prescriptions/${id}`, 'DELETE');
            app.ui.toast('Prescription deleted successfully.', 'success');
            if (app.patient && typeof app.patient.loadPrescriptions === 'function') {
                app.patient.loadPrescriptions();
            }
        } catch (err) {
            console.error('Fallback deletePrescription error:', err);
            app.ui.toast('Delete failed', 'error');
        }
    };
}

// Global error handler for 503 service unavailable + network issues
window.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    if (reason && (
        reason.message?.includes('503') || 
        reason.message?.includes('Service Unavailable') ||
        reason.name === 'TypeError' && reason.message.includes('fetch')
    )) {
        app.ui.toast("Server temporarily unavailable. Please refresh or try later.", "error");
    }
});
