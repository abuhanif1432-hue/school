
```javascript
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, doc, updateDoc, deleteDoc, setDoc, getDoc, query, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// এখানে আপনার আগের Firebase প্রজেক্টের (sharo-web-app) আসল firebaseConfig বসান
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let allStudents = [];
let allResults = [];
let schoolSettings = {
    name: "শ্যারস এডুকেশন সেন্টার এন্ড হাই স্কুল",
    address: "স্থাপিত: ২০০০ | আধুনিক ডিজিটাল ক্যাম্পাস",
    headmaster: "প্রধান শিক্ষক",
    currentExam: "বার্ষিক পরীক্ষা - ২০২৭"
};

// মিডিয়াম অনুযায়ী শ্রেণি তালিকা নিয়ন্ত্রণ (ইংলিশ মিডিয়াম প্লে-৫ম, বাংলা প্লে-১০ম)
window.updateClassOptions = function(mediumId, classId) {
    const medium = document.getElementById(mediumId).value;
    const classSelect = document.getElementById(classId);
    const primaryClasses = ["প্লে", "নার্সারি", "১ম শ্রেণি", "২য় শ্রেণি", "৩য় শ্রেণি", "৪র্থ শ্রেণি", "৫ম শ্রেণি"];
    const highClasses = ["৬ষ্ঠ শ্রেণি", "৭ম শ্রেণি", "৮ম শ্রেণি", "৯ম শ্রেণি", "১০ম শ্রেণি"];

    classSelect.innerHTML = "";
    primaryClasses.forEach(c => classSelect.innerHTML += `<option value="${c}">${c}</option>`);
    if (medium === "বাংলা মিডিয়াম") {
        highClasses.forEach(c => classSelect.innerHTML += `<option value="${c}">${c}</option>`);
    }
};

// শ্রেণি ও বিভাগ অনুযায়ী বিষয় নির্ধারণ
function getSubjectsForClass(medium, stuClass, group) {
    if (medium === "ইংলিশ মিডিয়াম") {
        return ["English", "Bengali", "Mathematics", "Science / GK", "Religion"];
    }
    if (["প্লে", "নার্সারি", "১ম শ্রেণি", "২য় শ্রেণি"].includes(stuClass)) {
        return ["বাংলা", "ইংরেজি", "গণিত", "সাধারণ জ্ঞান ও অঙ্কন", "ধর্ম"];
    }
    if (["৩য় শ্রেণি", "৪র্থ শ্রেণি", "৫ম শ্রেণি"].includes(stuClass)) {
        return ["বাংলা", "ইংরেজি", "গণিত", "প্রাথমিক বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "ধর্ম"];
    }
    if (["৬ষ্ঠ শ্রেণি", "৭ম শ্রেণি", "৮ম শ্রেণি"].includes(stuClass)) {
        return ["বাংলা", "ইংরেজি", "গণিত", "বিজ্ঞান", "বাংলাদেশ ও বিশ্বপরিচয়", "আইসিটি", "ধর্ম"];
    }
    // ৯ম ও ১০ম শ্রেণি (বিভাগ অনুযায়ী)
    if (group === "বিজ্ঞান") {
        return ["বাংলা", "ইংরেজি", "গণিত", "পদার্থবিজ্ঞান", "রসায়ন", "জীববিজ্ঞান / উচ্চতর গণিত", "আইসিটি", "ধর্ম"];
    } else if (group === "মানবিক") {
        return ["বাংলা", "ইংরেজি", "গণিত", "ইতিহাস", "ভূগোল ও পরিবেশ", "পৌরনীতি", "আইসিটি", "ধর্ম"];
    } else {
        return ["বাংলা", "ইংরেজি", "গণিত", "হিসাববিজ্ঞান", "ফিন্যান্স ও ব্যাংকিং", "ব্যবসায় উদ্যোগ", "আইসিটি", "ধর্ম"];
    }
}

// ফলাফল ফরমে স্বয়ংক্রিয়ভাবে বিষয়গুলোর ইনপুট বক্স দেখানো
window.renderSubjectInputs = function() {
    const medium = document.getElementById('res-medium').value;
    const stuClass = document.getElementById('res-class').value;
    const group = document.getElementById('res-group').value;
    const subjects = getSubjectsForClass(medium, stuClass, group);

    const container = document.getElementById('dynamic-subjects');
    container.innerHTML = "";
    subjects.forEach((sub, idx) => {
        container.innerHTML += `
            <div>
                <label>${sub}:</label>
                <input type="number" class="sub-mark-input" data-subject="${sub}" placeholder="নম্বর (০-১০০)">
            </div>
        `;
    });
};

// লগইন অবস্থা চেক
onAuthStateChanged(auth, (user) => {
    if (user) {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('app-container').classList.remove('hidden');
        renderSubjectInputs();
        loadAllData();
    } else {
        document.getElementById('app-container').classList.add('hidden');
        document.getElementById('login-screen').classList.remove('hidden');
    }
});

window.loginUser = async function() {
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-password').value;
    const btn = document.getElementById('login-btn');
    btn.innerText = "লগইন হচ্ছে...";

    try {
        await signInWithEmailAndPassword(auth, email, pass);
        document.getElementById('login-error').innerText = "";
    } catch (error) {
        document.getElementById('login-error').innerText = "ইমেইল বা পাসওয়ার্ড সঠিক নয়!";
    } finally {
        btn.innerText = "লগইন করুন";
    }
};

window.logoutUser = async function() {
    await signOut(auth);
};

window.showTab = function(tabId, btnElement) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    if (btnElement) btnElement.classList.add('active');
};

async function loadAllData() {
    await loadSettings();
    await loadStudents();
    await loadFees();
    await loadResults();
}

// ১. শিক্ষার্থী কার্যক্রম
window.saveStudent = async function() {
    const id = document.getElementById('edit-stu-id').value;
    const name = document.getElementById('stu-name').value;
    const father = document.getElementById('stu-father').value;
    const roll = document.getElementById('stu-roll').value;
    const medium = document.getElementById('stu-medium').value;
    const stuClass = document.getElementById('stu-class').value;
    const group = document.getElementById('stu-group').value;
    const phone = document.getElementById('stu-phone').value;

    if (!name || !roll) return alert("অনুগ্রহ করে নাম এবং রোল নম্বর দিন!");

    const btn = document.getElementById('save-stu-btn');
    btn.innerText = "সেভ হচ্ছে...";

    try {
        if (id) {
            await updateDoc(doc(db, "students", id), { name, father, roll, medium, stuClass, group, phone });
            alert("শিক্ষার্থীর তথ্য আপডেট হয়েছে!");
        } else {
            await addDoc(collection(db, "students"), { name, father, roll, medium, stuClass, group, phone, createdAt: Date.now() });
            alert("নতুন শিক্ষার্থী ক্লাউডে যুক্ত হয়েছে!");
        }
        resetStudentForm();
        await loadStudents();
    } catch (e) {
        alert("সমস্যা হয়েছে: " + e.message);
    } finally {
        btn.innerText = "শিক্ষার্থী যুক্ত করুন";
    }
};

function resetStudentForm() {
    document.getElementById('edit-stu-id').value = '';
    document.getElementById('stu-name').value = '';
    document.getElementById('stu-father').value = '';
    document.getElementById('stu-roll').value = '';
    document.getElementById('stu-phone').value = '';
    document.getElementById('stu-form-title').innerText = "নতুন শিক্ষার্থী ভর্তি ফরম";
    document.getElementById('save-stu-btn').innerText = "শিক্ষার্থী যুক্ত করুন";
}

async function loadStudents() {
    const q = query(collection(db, "students"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    allStudents = [];
    snapshot.forEach(docSnap => allStudents.push({ id: docSnap.id, ...docSnap.data() }));
    document.getElementById('total-students').innerText = allStudents.length;
    renderStudentTable(allStudents);
}

function renderStudentTable(list) {
    const tbody = document.getElementById('student-table-body');
    tbody.innerHTML = '';
    list.forEach(stu => {
        tbody.innerHTML += `
            <tr>
                <td>${stu.roll}</td>
                <td><strong>${stu.name}</strong><br><small>পিতা: ${stu.father || '-'}</small></td>
                <td>${stu.medium}</td>
                <td>${stu.stuClass} (${stu.group})</td>
                <td>${stu.phone || '-'}</td>
                <td class="no-print">
                    <button class="btn-sm btn-admit" onclick="printAdmitCard('${stu.id}')">প্রবেশপত্র</button>
                    <button class="btn-sm btn-edit" onclick="editStudent('${stu.id}')">এডিট</button>
                    <button class="btn-sm btn-danger" onclick="deleteItem('students', '${stu.id}', loadStudents)">মুছুন</button>
                </td>
            </tr>
        `;
    });
}

window.filterStudents = function() {
    const searchText = document.getElementById('search-student').value.toLowerCase();
    const selectedClass = document.getElementById('filter-class').value;
    const filtered = allStudents.filter(stu => {
        const matchText = stu.name.toLowerCase().includes(searchText) || stu.roll.toLowerCase().includes(searchText);
        const matchClass = selectedClass === "" || stu.stuClass === selectedClass;
        return matchText && matchClass;
    });
    renderStudentTable(filtered);
};

window.editStudent = function(id) {
    const stu = allStudents.find(s => s.id === id);
    if (!stu) return;
    document.getElementById('edit-stu-id').value = stu.id;
    document.getElementById('stu-name').value = stu.name;
    document.getElementById('stu-father').value = stu.father || '';
    document.getElementById('stu-roll').value = stu.roll;
    document.getElementById('stu-medium').value = stu.medium;
    updateClassOptions('stu-medium', 'stu-class');
    document.getElementById('stu-class').value = stu.stuClass;
    document.getElementById('stu-group').value = stu.group;
    document.getElementById('stu-phone').value = stu.phone || '';
    document.getElementById('stu-form-title').innerText = "শিক্ষার্থীর তথ্য সংশোধন (এডিট)";
