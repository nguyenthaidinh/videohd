"use strict";

const details = {
    "11-hoc-vu-academic": {
        "group": "academic",
        "label": "Học vụ",
        "title": "Mở lớp và ghi danh học viên",
        "summary": "Dành cho quản trị viên Học vụ. Tạo khóa học và lớp, phân công giảng viên, ghi danh, đối chiếu danh sách và xếp lịch học cố định.",
        "note": "Video dùng dữ liệu minh họa. Tài khoản cần quyền quản lý Học vụ của trung tâm. Việc thêm hồ sơ học viên và việc ghi danh là hai thao tác lưu riêng."
    },
    "09-dang-nhap": {
        "group": "teacher",
        "label": "Bắt đầu",
        "title": "Đăng nhập và vào LMS",
        "summary": "Đăng nhập bằng tài khoản do trung tâm cấp, kiểm tra lớp được phân công và đăng xuất khi dùng máy chung.",
        "note": "Nếu thiếu lớp trong khu vực Giảng viên, hãy nhờ trung tâm kiểm tra phân công của tài khoản."
    },
    "10-giang-vien": {
        "group": "teacher",
        "label": "Giảng viên",
        "title": "Quản lý lớp và giảng dạy trên LMS",
        "summary": "Mở lớp phụ trách, xem người học, tổ chức nhóm, soạn bài, chuẩn bị bài giao, gửi thông báo và theo dõi tiến độ.",
        "note": "Video dùng một lớp minh họa. Menu tùy theo phân công và quyền. Phần Thêm đánh giá minh họa bước chuẩn bị. Các video tạo đề hướng dẫn riêng từng Studio."
    },
    "01-de-ngoai-ngu": {
        group: "language",
        label: "Đề ngoại ngữ",
        title: "Soạn đề ngoại ngữ",
        summary: "Soạn trực tiếp hoặc nhập mẫu Word cho 16 dạng câu hỏi về từ vựng, ngữ pháp và bốn kỹ năng.",
        note: "Nghe và viết, Nghe và chọn minh họa lưu bằng URL âm thanh mẫu. Phần ghép từ với hình dừng ở bước xem trước ảnh.",
    },
    "02-ielts-studio": {
        group: "ielts",
        label: "IELTS",
        title: "Tạo bộ đề IELTS",
        summary: "Tạo bộ đề theo kỹ năng, chọn mẫu Excel hoặc Word và kiểm tra kết quả sau khi nhập.",
        note: "Video có các chương Listening, Reading, Writing, Speaking, Mixed skills và bộ đề tùy chỉnh.",
    },
    "03-toeic-studio": {
        group: "toeic",
        label: "TOEIC",
        title: "Tạo bộ đề TOEIC",
        summary: "Tạo đề Listening & Reading, từng kỹ năng riêng hoặc bộ luyện tập tùy chỉnh.",
        note: "Phần Speaking & Writing minh họa bước tạo bộ đề. Mẫu Excel và Word trong video dành cho các Part Listening và Reading.",
    },
    "04-cambridge-starters": {
        group: "cambridge",
        label: "Cambridge",
        title: "Pre A1 Starters",
        summary: "Tạo bộ đề Starters, nhập câu mô tả và đáp án Yes/No trong Part 2 của Reading & Writing.",
    },
    "05-cambridge-movers": {
        group: "cambridge",
        label: "Cambridge",
        title: "A1 Movers",
        summary: "Tạo bộ đề Movers và soạn câu chọn lời đáp trong hội thoại ở Part 2 của Reading & Writing.",
    },
    "06-cambridge-flyers": {
        group: "cambridge",
        label: "Cambridge",
        title: "A2 Flyers",
        summary: "Tạo bộ đề Flyers và soạn bài điền từ vào một lá thư ở Part 6 của Reading & Writing.",
    },
    "07-cambridge-ket": {
        group: "cambridge",
        label: "Cambridge",
        title: "A2 Key for Schools (KET)",
        summary: "Tạo bộ đề A2 Key for Schools và soạn yêu cầu viết email hoặc lời nhắn ở Part 6 của Reading & Writing.",
    },
    "08-cambridge-pet": {
        group: "cambridge",
        label: "Cambridge",
        title: "B1 Preliminary for Schools (PET)",
        summary: "Tạo bộ đề B1 Preliminary for Schools và soạn hai lựa chọn bài báo hoặc truyện ở Part 2 của Writing.",
    },
};
const cambridgeNote = "Video minh họa một Part. Nếu soạn đề đầy đủ, hãy hoàn thiện các Part còn lại và dùng Rà cấu trúc toàn đề trước khi in.";
const videos = (window.examGuideChapters ?? []).map(video => ({ ...video, ...details[video.id] }));
const library = document.querySelector("#guide-list");
const chapters = document.querySelector("#chapter-list");
const search = document.querySelector("#guide-search");
const filters = document.querySelector("#guide-filters");
const player = document.querySelector("#lesson-video");
const playerError = document.querySelector("#playback-error");
const videoTitle = document.querySelector("#video-title");
const status = document.querySelector("#search-status");
let active = null;
let filter = "all";
let pendingSeek = 0;
let playingChapter = -1;

function fold(text) {
    return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").trim();
}

function clock(seconds) {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function span(className, text) {
    const node = document.createElement("span");
    node.className = className;
    node.textContent = text;
    return node;
}

function renderLibrary() {
    const words = fold(search.value).split(/\s+/).filter(Boolean);
    const matches = (text) => words.every(word => fold(text).includes(word));
    const items = videos.filter(video => filter === "all" || video.group === filter).flatMap(video => {
        const entryText = `${video.title} ${video.label} ${video.summary}`;
        const matchingChapter = video.chapters.findIndex(chapter => matches(`${entryText} ${chapter.title}`));
        if (words.length && matchingChapter === -1) return [];
        const result = words.length && !matches(entryText) ? matchingChapter : -1;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "video-choice";
        button.dataset.video = video.id;
        button.dataset.chapter = result < 0 ? 0 : result;
        const thumb = document.createElement("img");
        thumb.src = `assets/${video.id}.jpg`;
        thumb.alt = "";
        const text = span("choice-text", "");
        text.append(span("choice-title", video.title),
            span("choice-meta", result >= 0 ? video.chapters[result].title :
                (video.group === "cambridge" ? "Cambridge · 1 Part mẫu" : `${video.chapters.length} chương`)));
        button.append(thumb, text, span("choice-time", clock(video.duration)));
        const row = document.createElement("li");
        row.append(button);
        return [row];
    });
    library.replaceChildren(...items);
    status.textContent = items.length ? "" : "Chưa tìm thấy video phù hợp.";
    reflectVideoSelection();
}

function reflectVideoSelection() {
    for (const button of library.querySelectorAll("button")) {
        if (button.dataset.video === active?.id) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
    }
}

function renderChapters(video) {
    document.querySelector("#chapter-count").textContent = `${video.chapters.length} chương`;
    chapters.replaceChildren(...video.chapters.map((chapter, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.chapter = index;
        button.className = "chapter-choice";
        button.append(span("chapter-title", chapter.title), span("chapter-time", clock(chapter.start)));
        const item = document.createElement("li");
        item.append(button);
        return item;
    }));
    playingChapter = -1;
}

function highlightChapter(index) {
    if (playingChapter === index) return;
    chapters.querySelector("[aria-current]")?.removeAttribute("aria-current");
    chapters.querySelector(`[data-chapter="${index}"]`)?.setAttribute("aria-current", "true");
    playingChapter = index;
}

function seek(index) {
    const chapter = active.chapters[index];
    if (player.readyState >= 1) {
        player.currentTime = chapter.start;
        pendingSeek = null;
    } else {
        pendingSeek = chapter.start;
    }
    highlightChapter(index);
}

function address(video, index) {
    const fragment = `#${video.id}${index ? "/" + (index + 1) : ""}`;
    if (location.hash === fragment) return;
    try {
        history.replaceState(null, "", fragment);
    } catch {
        location.hash = fragment;
    }
}

function showVideo(video, index = 0, updateAddress = true) {
    if (index < 0 || index >= video.chapters.length) index = 0;
    if (active?.id !== video.id) {
        active = video;
        player.pause();
        playerError.hidden = true;
        player.poster = `assets/${video.id}.jpg`;
        player.querySelector("source").src = `videos/${video.id}.mp4`;
        player.load();
        videoTitle.textContent = video.title;
        document.querySelector("#video-group").textContent = video.label;
        document.querySelector("#video-description").textContent = video.summary;
        document.querySelector("#video-note").textContent = video.note ?? cambridgeNote;
        document.querySelector("#download-video").href = `videos/${video.id}.mp4`;
        document.querySelector("#download-captions").href = `videos/${video.id}.srt`;
        renderChapters(video);
        reflectVideoSelection();
    }
    seek(index);
    if (updateAddress) address(video, index);
}

function fromFragment() {
    const [id, number] = location.hash.slice(1).split("/");
    const video = videos.find(item => item.id === id);
    if (video) showVideo(video, Math.max(0, (Number.parseInt(number, 10) || 1) - 1), false);
    return Boolean(video);
}

function revealPlayer() {
    const { top, bottom } = player.getBoundingClientRect();
    if (matchMedia("(max-width: 780px)").matches || bottom < 120 || top > innerHeight - 110) {
        videoTitle.scrollIntoView({ block: "start" });
    }
}

filters.addEventListener("click", event => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    filter = button.dataset.filter;
    filters.querySelector("[aria-pressed=true]").setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    renderLibrary();
});
search.addEventListener("input", renderLibrary);
library.addEventListener("click", event => {
    const button = event.target.closest("[data-video]");
    if (!button) return;
    showVideo(videos.find(video => video.id === button.dataset.video), Number(button.dataset.chapter));
    revealPlayer();
});
chapters.addEventListener("click", event => {
    const button = event.target.closest("[data-chapter]");
    if (!button) return;
    showVideo(active, Number(button.dataset.chapter));
    revealPlayer();
});
player.addEventListener("loadedmetadata", () => {
    if (pendingSeek !== null) {
        player.currentTime = pendingSeek;
        pendingSeek = null;
    }
});
player.addEventListener("timeupdate", () => {
    if (!active || pendingSeek !== null) return;
    for (let i = active.chapters.length - 1; i >= 0; i--) {
        if (player.currentTime >= active.chapters[i].start - 0.12) {
            highlightChapter(i);
            break;
        }
    }
});
player.addEventListener("error", () => { playerError.hidden = false; });
window.addEventListener("hashchange", fromFragment);
renderLibrary();
if (videos.length && !fromFragment()) showVideo(videos[0], 0, false);
