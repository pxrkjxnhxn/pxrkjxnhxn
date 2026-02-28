// Data Store
let brands = [];
let dailyTasks = [];

const brandForm = document.getElementById('brand-form');
const brandListEl = document.getElementById('brand-list');
const mailBrandSelect = document.getElementById('mail-brand-select');
const brandCountEl = document.getElementById('brand-count');

// ==== 1. Init & Persistence ====

function init() {
    loadBrands();
    loadTasks();
    setupNavigation();
    setupBrandDB();
    setupMailWorkspace();
    setupKanban();

    // Restore last active tab
    const lastTab = localStorage.getItem('editor-hq-active-tab') || 'daily-scheduler';
    const activeNavBtn = document.querySelector(`.nav-item[data-target="${lastTab}"]`);
    if (activeNavBtn) activeNavBtn.click();
}

function loadBrands() {
    const data = localStorage.getItem('editor-hq-2-brands');
    if (data) brands = JSON.parse(data);
}

function saveBrands() {
    localStorage.setItem('editor-hq-2-brands', JSON.stringify(brands));
}

function loadTasks() {
    const data = localStorage.getItem('editor-hq-daily-tasks');
    if (data) dailyTasks = JSON.parse(data);
}

function saveTasks() {
    localStorage.setItem('editor-hq-daily-tasks', JSON.stringify(dailyTasks));
}

// ==== 1.5. Navigation Logic ====
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const viewSections = document.querySelectorAll('.view-section');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            const targetId = item.getAttribute('data-target');
            viewSections.forEach(section => {
                section.classList.remove('active');
            });
            document.getElementById(targetId).classList.add('active');

            // Save state
            localStorage.setItem('editor-hq-active-tab', targetId);
        });
    });
}

// ==== 2. Brand DB ====
function setupBrandDB() {
    brandForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('brand-name').value.trim();
        const contact = document.getElementById('brand-contact').value.trim();
        const tone = document.getElementById('brand-tone').value;

        if (!name || !contact || !tone) return;

        const newBrand = {
            id: 'b-' + Date.now(),
            name,
            contact,
            tone
        };
        brands.push(newBrand);
        saveBrands();
        renderBrands();

        brandForm.reset();
    });

    renderBrands();
}

function deleteBrand(id) {
    if (confirm('해당 브랜드를 삭제하시겠습니까?')) {
        brands = brands.filter(b => b.id !== id);
        saveBrands();
        renderBrands();
    }
}

function renderBrands() {
    brandListEl.innerHTML = '';
    brandCountEl.textContent = `(${brands.length})`;

    // sorting by newest
    [...brands].reverse().forEach(b => {
        const card = document.createElement('div');
        card.className = 'brand-card';
        card.innerHTML = `
            <h4>${b.name}</h4>
            <div class="contact">담당자: ${b.contact}</div>
            <div class="tone">${b.tone}</div>
            <button class="btn-delete" title="삭제" onclick="deleteBrand('${b.id}')">&times;</button>
        `;
        brandListEl.appendChild(card);
    });

    updateMailBrandSelect();
}

// ==== 2.5. Daily Scheduler ====
let draggedTaskId = null;

function setupKanban() {
    renderTasks();
}

function dragStart(e, id) {
    draggedTaskId = id;
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function dragEnd(e) {
    e.target.classList.remove('dragging');
    draggedTaskId = null;
}

window.allowDrop = function (e) {
    e.preventDefault();
}

window.drop = function (e) {
    e.preventDefault();
    const zone = e.target.closest('.card-list');
    if (!zone || !draggedTaskId) return;

    const newStatus = zone.getAttribute('data-status');
    const taskIndex = dailyTasks.findIndex(t => t.id === draggedTaskId);

    if (taskIndex > -1) {
        const oldStatus = dailyTasks[taskIndex].status;
        dailyTasks[taskIndex].status = newStatus;

        // 애미메이션 플래그
        if (oldStatus !== 'done' && newStatus === 'done') {
            dailyTasks[taskIndex].justDone = true;
        }

        saveTasks();
        renderTasks();
    }
}

// 모달 제어 변수
let targetStatusForModal = 'todo';

window.addDailyTask = function (status) {
    targetStatusForModal = status;
    document.getElementById('kickoff-text').value = '';
    document.getElementById('kickoff-category').value = '일반';
    document.getElementById('kickoff-time').value = '1h';
    document.getElementById('kickoff-urgency').value = '보통';

    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('kickoff-deadline').value = today;

    document.getElementById('kickoff-modal').classList.add('active');
    setTimeout(() => document.getElementById('kickoff-text').focus(), 100);
}

window.closeKickoffModal = function () {
    document.getElementById('kickoff-modal').classList.remove('active');
}

window.fillTemplate = function (text) {
    const input = document.getElementById('kickoff-text');
    input.value = text + ' ';
    input.focus();
}

window.submitKickoffTask = function () {
    const text = document.getElementById('kickoff-text').value;
    const category = document.getElementById('kickoff-category').value;
    const time = document.getElementById('kickoff-time').value;
    const urgency = document.getElementById('kickoff-urgency').value;
    const deadline = document.getElementById('kickoff-deadline').value;

    if (!text || !text.trim()) {
        alert("업무 상세 내용을 입력해주세요.");
        return;
    }

    let catEmoji = "📌";
    if (category === "골프") catEmoji = "⛳️";
    if (category === "캐주얼") catEmoji = "👖";
    if (category === "키즈") catEmoji = "🧸";
    if (category === "상권") catEmoji = "🏙️";
    if (category === "AI") catEmoji = "🤖";
    if (category === "르포") catEmoji = "📸";

    let urgEmoji = "";
    if (urgency === "긴급") urgEmoji = "🚨";
    if (urgency === "중요") urgEmoji = "🔥";

    // Created At (MM.DD format)
    const now = new Date();
    const createdDate = `${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

    const newTask = {
        id: 'task-' + Date.now(),
        text: text.trim(),
        status: targetStatusForModal,
        categoryName: category,
        categoryEmoji: catEmoji,
        time: time,
        urgency: urgency,
        urgencyEmoji: urgEmoji,
        deadline: deadline,
        createdAt: createdDate
    };

    dailyTasks.push(newTask);
    saveTasks();
    renderTasks();
    closeKickoffModal();
}


// ==== Task Edit Modal ====
let editingTaskId = null;

window.openTaskEditModal = function (id) {
    const task = dailyTasks.find(t => t.id === id);
    if (!task) return;

    editingTaskId = id;

    // Fill the inputs
    document.getElementById('edit-text').value = task.text || '';
    document.getElementById('edit-category').value = task.categoryName || '일반';
    document.getElementById('edit-time').value = task.time || '1h';
    document.getElementById('edit-urgency').value = task.urgency || '보통';

    // Set date (fallback to today if empty)
    if (task.deadline) {
        document.getElementById('edit-deadline').value = task.deadline;
    } else {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('edit-deadline').value = today;
    }

    document.getElementById('task-edit-modal').classList.add('active');
}

window.closeTaskEditModal = function () {
    document.getElementById('task-edit-modal').classList.remove('active');
    editingTaskId = null;
}

window.saveTaskEdit = function () {
    if (!editingTaskId) return;

    const taskIndex = dailyTasks.findIndex(t => t.id === editingTaskId);
    if (taskIndex === -1) return;

    const text = document.getElementById('edit-text').value;
    const category = document.getElementById('edit-category').value;
    const time = document.getElementById('edit-time').value;
    const urgency = document.getElementById('edit-urgency').value;
    const deadline = document.getElementById('edit-deadline').value;

    if (!text || !text.trim()) {
        alert("업무 상세 내용을 입력해주세요.");
        return;
    }

    let catEmoji = "📌";
    if (category === "골프") catEmoji = "⛳️";
    if (category === "캐주얼") catEmoji = "👖";
    if (category === "키즈") catEmoji = "🧸";
    if (category === "상권") catEmoji = "🏙️";
    if (category === "AI") catEmoji = "🤖";
    if (category === "르포") catEmoji = "📸";

    let urgEmoji = "";
    if (urgency === "긴급") urgEmoji = "🚨";
    if (urgency === "중요") urgEmoji = "🔥";

    // Update object leaving createdAt as is
    dailyTasks[taskIndex].text = text.trim();
    dailyTasks[taskIndex].categoryName = category;
    dailyTasks[taskIndex].categoryEmoji = catEmoji;
    dailyTasks[taskIndex].time = time;
    dailyTasks[taskIndex].urgency = urgency;
    dailyTasks[taskIndex].urgencyEmoji = urgEmoji;
    dailyTasks[taskIndex].deadline = deadline;

    saveTasks();
    renderTasks();
    closeTaskEditModal();
}

window.sendTaskToGemini = function () {
    const text = document.getElementById('edit-text').value.trim();

    if (!text) {
        alert("먼저 상세 내용을 입력해주세요.");
        return;
    }

    const instruction = "[지침: 너는 패션 전문 기자다. 아래 내용을 바탕으로 전문적인 기사 초안을 작성해줘]";
    const finalPrompt = `${instruction}\n\n[사용자 입력: ${text}]`;

    navigator.clipboard.writeText(finalPrompt).then(() => {
        alert("프롬프트와 원고가 복사되었습니다. 제미나이 페이지에서 바로 붙여넣기(Ctrl+V) 하세요!");
        window.open('https://gemini.google.com/app', '_blank');
        closeTaskEditModal();
    }).catch(err => {
        alert("클립보드 복사 실패: " + err);
    });
}

window.deleteTask = function (e, id) {
    if (e) e.stopPropagation();
    dailyTasks = dailyTasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
}

window.resetDailyScheduler = function () {
    if (confirm('오늘의 업무 보드를 모두 초기화하시겠습니까? (완료된 항목도 모두 삭제됩니다)')) {
        dailyTasks = [];
        saveTasks();
        renderTasks();
    }
}

function renderTasks() {
    const lists = {
        todo: document.querySelector('.card-list[data-status="todo"]'),
        doing: document.querySelector('.card-list[data-status="doing"]'),
        done: document.querySelector('.card-list[data-status="done"]')
    };

    Object.values(lists).forEach(list => list.innerHTML = '');

    let counts = { todo: 0, doing: 0, done: 0 };

    dailyTasks.forEach(task => {
        counts[task.status]++;

        const card = document.createElement('div');
        card.className = 'task-card';
        if (task.urgency === '긴급') card.classList.add('priority-긴급');
        if (task.urgency === '중요') card.classList.add('priority-중요');

        if (task.justDone) {
            card.classList.add('just-done');
            delete task.justDone;
            saveTasks();
        }
        card.setAttribute('draggable', 'true');
        card.ondragstart = (e) => dragStart(e, task.id);
        card.ondragend = (e) => dragEnd(e);
        card.onclick = () => openTaskEditModal(task.id);

        // D-Day Logic
        let dDayHtml = '';
        if (task.status === 'done') {
            dDayHtml = `<span class="badge-dday done-mark">✅</span>`;
        } else if (task.deadline) {
            const todayStr = new Date().toISOString().split('T')[0];
            const tDate = new Date(todayStr);
            const dDate = new Date(task.deadline);
            const diffTime = dDate - tDate;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays < 0) {
                dDayHtml = `<span class="badge-dday urgent">D+${Math.abs(diffDays)}</span>`;
            } else if (diffDays === 0) {
                dDayHtml = `<span class="badge-dday urgent">D-Day</span>`;
            } else {
                dDayHtml = `<span class="badge-dday">D-${diffDays}</span>`;
            }
        }

        card.innerHTML = `
            <div class="task-card-header">
                <div class="task-header-left">
                    ${task.urgencyEmoji ? `<span class="urgency-icon">${task.urgencyEmoji}</span>` : ''}
                    <div class="task-badges">
                        ${task.categoryName !== '일반' ? `<span class="badge-category">${task.categoryEmoji} ${task.categoryName}</span>` : ''}
                        <span class="badge-time">[${task.time}]</span>
                    </div>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                    ${dDayHtml}
                    <button class="task-delete" onclick="deleteTask(event, '${task.id}')" title="삭제">&times;</button>
                </div>
            </div>
            <div class="task-content">${task.text}</div>
            <div class="task-footer">등록: ${task.createdAt || '오늘'}</div>
        `;

        if (lists[task.status]) {
            lists[task.status].appendChild(card);
        }
    });

    // 각 카테고리 맨 아래에 퀵 추가 영역(플레이스홀더) 삽입
    Object.keys(lists).forEach(status => {
        if (lists[status]) {
            const placeholder = document.createElement('div');
            placeholder.className = 'btn-quick-add drop-zone';
            placeholder.innerHTML = `
                <div style="font-weight:600; font-size:15px; color:#8b95a1; margin-bottom:6px;">＋ 새 업무 추가</div>
                <div style="font-size:12px; color:#adb5bd; font-weight:400;">여기를 클릭하거나 파일을 드래그하세요</div>
            `;
            placeholder.onclick = () => addDailyTask(status);
            lists[status].appendChild(placeholder);
        }
    });

    // 카운트 업데이트
    const countTodoEl = document.getElementById('count-todo');
    const countDoingEl = document.getElementById('count-doing');
    const countDoneEl = document.getElementById('count-done');
    if (countTodoEl) countTodoEl.textContent = counts.todo;
    if (countDoingEl) countDoingEl.textContent = counts.doing;
    if (countDoneEl) countDoneEl.textContent = counts.done;

    // 진행률 업데이트
    const total = dailyTasks.length;
    const progressPercent = total === 0 ? 0 : Math.round((counts.done / total) * 100);

    const progressTextEl = document.getElementById('progress-percent');
    const progressBarEl = document.getElementById('daily-progress-bar');
    if (progressTextEl && progressBarEl) {
        progressTextEl.textContent = progressPercent + '%';
        progressBarEl.style.width = progressPercent + '%';
    }
}

// ==== 4. Mail Assistant ====
function setupMailWorkspace() {
    mailBrandSelect.addEventListener('change', (e) => {
        const b = brands.find(x => x.id === e.target.value);
        const hint = document.getElementById('mail-brand-hint');
        if (b) {
            hint.textContent = `담당자: ${b.contact} | 브랜드 성향: ${b.tone}`;
        } else {
            hint.textContent = '';
        }
    });
}

function updateMailBrandSelect() {
    const currentVal = mailBrandSelect.value;
    mailBrandSelect.innerHTML = '<option value="" disabled selected>브랜드를 선택하세요</option>';

    brands.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b.id;
        opt.textContent = b.name;
        mailBrandSelect.appendChild(opt);
    });

    if (brands.find(b => b.id === currentVal)) {
        mailBrandSelect.value = currentVal;
    } else {
        document.getElementById('mail-brand-hint').textContent = '';
    }
}

window.generateMail = function () {
    const brandId = mailBrandSelect.value;
    if (!brandId) {
        alert("수신할 브랜드를 선택해주세요.");
        return;
    }

    const brand = brands.find(b => b.id === brandId);
    const purpose = document.getElementById('mail-purpose').value;
    const extra = document.getElementById('mail-extra').value.trim();

    const outBox = document.getElementById('mail-output');

    const systemPrompt = `당신은 패션 매거진의 품격 있는 시니어 에디터입니다. 
지루하고 뻔한 '와이드 메일(대량 발송 메일)' 느낌을 철저히 배제하고, 상대방의 브랜드 성향과 가치를 깊이 이해하고 존중하는 개별 맞춤형 메일을 작성하세요. 
매우 정중하면서도 프로페셔널한 톤을 철저하게 유지해야 합니다.
텍스트(줄바꿈 포함) 형태로만 메일 본문을 반환하고 다른 인삿말이나 부가 설명은 하지 마세요.`;

    const userPrompt = `
수신 브랜드 이름: ${brand.name}
수신 담당자 이름: ${brand.contact}
브랜드 성향: ${brand.tone}
메일 발송 목적: ${purpose}
추가 요청사항/강조점: ${extra || '없음'}

위 정보를 바탕으로, 해당 브랜드의 결(Tone & Manner)에 가장 잘 맞는 인사말과 본문을 포함하여 품격 있는 메일 초안을 작성해주세요.`;

    const finalPrompt = `[지침: ${systemPrompt}]\n\n[사용자 입력: ${userPrompt}]`;

    navigator.clipboard.writeText(finalPrompt).then(() => {
        outBox.value = "프롬프트와 정보가 클립보드에 복사되었습니다.\n새 창으로 열리는 제미나이 페이지에서 바로 붙여넣기(Ctrl+V 혹은 Cmd+V) 하세요!";
        setTimeout(() => {
            window.open('https://gemini.google.com/app', '_blank');
        }, 1500);
    }).catch(err => {
        alert("클립보드 복사 실패: " + err);
    });
}

window.copyMail = function () {
    const outBox = document.getElementById('mail-output');
    if (!outBox.value || outBox.value.includes("작성 중입니다")) {
        alert("복사할 내용이 없습니다.");
        return;
    }

    navigator.clipboard.writeText(outBox.value).then(() => {
        alert("클립보드에 성공적으로 복사되었습니다. ( Cmd + V 로 붙여넣기 )");
    }).catch(err => {
        alert("복사 실패: " + err);
    });
}

// ==== Auto-Blur for Date Inputs ====
document.addEventListener('DOMContentLoaded', () => {
    const kickoffDeadline = document.getElementById('kickoff-deadline');
    if (kickoffDeadline) {
        kickoffDeadline.addEventListener('change', function () {
            this.blur();
        });
    }

    const editDeadline = document.getElementById('edit-deadline');
    if (editDeadline) {
        editDeadline.addEventListener('change', function () {
            this.blur();
        });
    }
});

// 런타임 시작
init();
