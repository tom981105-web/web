// board.js

let boardPosts = JSON.parse(localStorage.getItem('board_posts')) || [];
const currentUser = localStorage.getItem('current_user') || '익명';
let currentOpenPostId = null;
let selectedInlineImage = null;
let isSubmittingPost = false;
const boardApi = (window.APP_CONFIG && typeof window.APP_CONFIG.api === 'function')
    ? window.APP_CONFIG.api
    : (path) => path;

// 초기 샘플 데이터
if (boardPosts.length === 0) {
    boardPosts = [
        {
            id: 2,
            title: "에반게리온 극장판 드디어 다 봤습니다.",
            content: "결말이 되게 난해하네요.. 해석본 찾아봐야 할 듯 ㅠㅠ \n다들 어떻게 보셨나요?",
            author: "admin",
            date: "2024-03-20 14:30",
            views: 42,
            likes: 5,
            comments: [
                { author: "철수", text: "저도 완전히 이해하진 못했습니다 ㅋㅋ", date: "2024-03-20 15:00" }
            ]
        },
        {
            id: 1,
            title: "가입 인사 먼저 드립니다!",
            content: "안녕하세요! 초대 코드 받아서 방금 막 가입했습니다. 잘 부탁드립니다~",
            author: "철수",
            date: "2024-03-19 09:15",
            views: 105,
            likes: 12,
            comments: [
                { author: "admin", text: "환영합니다! 편하게 이용해주세요.", date: "2024-03-19 09:20" }
            ]
        }
    ];
    savePosts();
}

// 로컬 스토리지 저장
function savePosts() {
    localStorage.setItem('board_posts', JSON.stringify(boardPosts));
}

function savePostsSafely() {
    try {
        savePosts();
        return true;
    } catch (error) {
        console.error('[Board] 게시글 저장 실패:', error);
        alert('게시글 저장 중 오류가 발생했습니다. 내용이나 이미지 수가 너무 많을 수 있습니다.');
        return false;
    }
}

function getEditorElements() {
    return {
        richEditor: document.getElementById('richEditor'),
        editorStatus: document.getElementById('editorStatus'),
        submitPostBtn: document.getElementById('submitPostBtn'),
        postTitle: document.getElementById('postTitle')
    };
}

function resetWriteForm() {
    const { richEditor, postTitle, editorStatus, submitPostBtn } = getEditorElements();
    document.getElementById('writeForm').reset();
    richEditor.innerHTML = '<p><br></p>';
    if (postTitle) postTitle.value = '';
    selectedInlineImage = null;
    if (editorStatus) editorStatus.textContent = '본문을 작성해 주세요.';
    if (submitPostBtn) {
        submitPostBtn.disabled = false;
        submitPostBtn.textContent = '등록하기';
    }
    isSubmittingPost = false;
}

function setEditorStatus(message) {
    const { editorStatus } = getEditorElements();
    if (editorStatus) editorStatus.textContent = message;
}

function clearSelectedInlineImage() {
    if (selectedInlineImage) {
        selectedInlineImage.classList.remove('selected-inline-image');
    }
    selectedInlineImage = null;
}

function selectInlineImage(img) {
    clearSelectedInlineImage();
    if (img) {
        selectedInlineImage = img;
        selectedInlineImage.classList.add('selected-inline-image');
        setEditorStatus('이미지를 선택했습니다. 툴바의 크기 버튼으로 조절할 수 있어요.');
    }
}

function bindInlineImageSelection(root) {
    if (!root) return;

    root.querySelectorAll('img').forEach(img => {
        img.dataset.inlineImage = 'true';
    });
}

// FMKorea 스타일 날짜 포맷 (오늘 등록된 글은 HH:MM, 이전 글은 YYYY.MM.DD)
function formatDate(dateString) {
    if(!dateString) return "";
    
    // dateString 형식이 "YYYY-MM-DD HH:MM" 이라고 가정
    const parts = dateString.split(' ');
    const ds = parts[0];
    const ts = parts[1] || "";
    
    const todayStr = new Date().toISOString().split('T')[0];
    
    if(ds === todayStr && ts) {
        return ts; // 오늘 올린 글은 시간만 표시
    } else {
        // 이전 글은 날짜만 표시 
        return ds.replace(/-/g, '.');
    }
}

// 게시글 리스트 렌더링
function renderBoard(filterType = "", filterQuery = "") {
    const tbody = document.getElementById('boardBody');
    tbody.innerHTML = "";

    // 공지 우선 정렬 후 최신의 글 순 정렬
    let sortedList = [...boardPosts].sort((a,b) => {
        if (a.isNotice && !b.isNotice) return -1;
        if (!a.isNotice && b.isNotice) return 1;
        return b.id - a.id;
    });

    // 검색 필터
    if (filterQuery) {
        const q = filterQuery.toLowerCase();
        sortedList = sortedList.filter(p => {
            if(filterType === 'title') return p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q);
            if(filterType === 'author') return p.author.toLowerCase().includes(q);
            return true;
        });
    }

    if (sortedList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="padding: 60px; color: #94a3b8; font-size: 1.1rem;">작성된 게시글이 없습니다.</td></tr>`;
        return;
    }

    sortedList.forEach(post => {
        // 댓글 갯수 태그 (답글 포함 계산)
        const cCount = post.comments ? post.comments.reduce((sum, c) => sum + 1 + (c.reply ? 1 : 0), 0) : 0;
        const commentCount = cCount > 0 ? `<span class="comment-count">[${cCount}]</span>` : '';
        
        let hotTag = '';
        if (post.isNotice) {
            hotTag = `<span class="hot-tag" style="background:rgba(245, 158, 11, 0.2); color:#fbbf24; border:1px solid rgba(245, 158, 11, 0.4);">공지</span> `;
        } else if (post.likes >= 10) {
            hotTag = `<span class="hot-tag">인기</span> `;
        }

        const imageIcon = post.image ? ' <span style="font-size:0.8rem;">🖼️</span>' : '';
        
        // 닉네임 처리 (더 강인한 룩업)
        const users = JSON.parse(localStorage.getItem('users_db') || '{}');
        const authorId = post.author ? post.author.trim() : '';
        const authorDisplayName = (users[authorId] && users[authorId].nickname) ? users[authorId].nickname : authorId;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${post.id}</td>
            <td class="title-cell" onclick="openPostDetail(${post.id})">
                ${hotTag}${post.title} ${imageIcon} ${commentCount}
            </td>
            <td>${authorDisplayName}</td>
            <td>${formatDate(post.date)}</td>
            <td>${post.views}</td>
            <td>${post.likes}</td>
        `;
        tbody.appendChild(tr);
    });
}

window.searchPosts = function() {
    const type = document.getElementById('searchType').value;
    const query = document.getElementById('searchInput').value;
    renderBoard(type, query);
};

// -- 글쓰기 모달 제어 --
const writeModal = document.getElementById('writeModal');
window.openWriteModal = function() {
    writeModal.style.display = 'block';
    document.getElementById('postTitle').focus();
    
    if (currentUser === 'admin') {
        document.getElementById('noticeToggleContainer').style.display = 'flex';
    } else {
        document.getElementById('noticeToggleContainer').style.display = 'none';
        document.getElementById('isNotice').checked = false;
    }
    
    clearSelectedInlineImage();
    setEditorStatus('본문을 작성해 주세요.');
};
window.closeWriteModal = function() {
    writeModal.style.display = 'none';
    resetWriteForm();
};

window.execCommand = function(command, value = null) {
    document.execCommand(command, false, value);
    document.getElementById('richEditor').focus();
};

window.insertImageTrigger = function() {
    document.getElementById('inlineImageInput').click();
};

window.handleInlineImage = async function(input) {
    if(input.files && input.files[0]) {
        const file = input.files[0];
        const formData = new FormData();
        formData.append('file', file);
        setEditorStatus('이미지를 업로드하는 중입니다...');
        
        try {
            const res = await fetch(boardApi('/api/upload'), {
                method: 'POST', body: formData
            });
            const data = await res.json();
            if(data.success) {
                const imgHtml = `<img src="${data.url}" data-inline-image="true" style="width:70%; max-width:100%; border-radius:8px; margin:15px auto; display:block;">`;
                document.execCommand('insertHTML', false, imgHtml);
                bindInlineImageSelection(document.getElementById('richEditor'));
                setEditorStatus('이미지가 추가되었습니다. 이미지를 클릭하면 크기를 바꿀 수 있어요.');
            } else {
                alert('이미지 업로드 실패: ' + data.error);
                setEditorStatus('이미지 업로드에 실패했습니다.');
            }
        } catch(e) {
            alert('서버 연결 실패');
            setEditorStatus('이미지 업로드에 실패했습니다.');
        } finally {
            input.value = '';
        }
    }
};

window.resizeSelectedImage = function(size) {
    if (!selectedInlineImage) {
        alert('먼저 본문 안의 이미지를 클릭해 선택해 주세요.');
        return;
    }

    const widths = {
        small: '35%',
        medium: '55%',
        large: '75%',
        full: '100%'
    };

    selectedInlineImage.style.width = widths[size] || '70%';
    selectedInlineImage.style.maxWidth = '100%';
    selectedInlineImage.style.display = 'block';
    selectedInlineImage.style.margin = size === 'full' ? '15px 0' : '15px auto';
    setEditorStatus(`이미지 크기를 ${size === 'small' ? '작게' : size === 'medium' ? '보통' : size === 'large' ? '크게' : '꽉차게'} 조절했습니다.`);
};

document.getElementById('writeForm').onsubmit = function(e) {
    e.preventDefault();
    if (isSubmittingPost) return;

    const { richEditor, submitPostBtn } = getEditorElements();
    const title = document.getElementById('postTitle').value;
    const content = richEditor.innerHTML;
    const isNotice = document.getElementById('isNotice') && document.getElementById('isNotice').checked;

    if (!title.trim()) {
        alert('제목을 입력해 주세요.');
        return;
    }

    if (!richEditor.textContent.trim() && !richEditor.querySelector('img')) {
        alert('본문 내용을 입력해 주세요.');
        return;
    }

    isSubmittingPost = true;
    if (submitPostBtn) {
        submitPostBtn.disabled = true;
        submitPostBtn.textContent = '등록 중...';
    }
    setEditorStatus('게시글을 저장하는 중입니다...');
    
    // 현재 한국 시간 계산
    const now = new Date();
    const pad = n => n.toString().padStart(2, '0');
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

    // Auto increment ID
    const newId = boardPosts.length > 0 ? Math.max(...boardPosts.map(p => p.id)) + 1 : 1;

    boardPosts.push({
        id: newId,
        title: title,
        content: content,
        author: currentUser,
        date: dateStr,
        views: 0,
        likes: 0,
        dislikes: 0,
        comments: [],
        isNotice: isNotice,
        isRich: true
    });

    if (!savePostsSafely()) {
        boardPosts.pop();
        if (submitPostBtn) {
            submitPostBtn.disabled = false;
            submitPostBtn.textContent = '등록하기';
        }
        isSubmittingPost = false;
        setEditorStatus('게시글 저장에 실패했습니다.');
        return;
    }

    renderBoard();
    closeWriteModal();
};

// -- 게시글 상세 뷰 (Post Detail) --
const detailModal = document.getElementById('postDetailModal');

window.openPostDetail = function(id) {
    const post = boardPosts.find(p => p.id === id);
    if(!post) return;

    // 조회수 증가
    post.views++;
    savePosts();
    
    currentOpenPostId = id;

    const users = JSON.parse(localStorage.getItem('users_db') || '{}');
    const authorId = post.author ? post.author.trim() : '';
    const authorDisplayName = (users[authorId] && users[authorId].nickname) ? users[authorId].nickname : authorId;

    document.getElementById('detailTitle').innerText = post.title;
    document.getElementById('detailAuthor').innerText = authorDisplayName;
    document.getElementById('detailTime').innerText = formatDate(post.date);
    document.getElementById('detailViews').innerText = post.views;
    
    const imgHtml = post.image ? `<img src="${post.image}" style="max-width:100%; border-radius:8px; margin-bottom:20px; box-shadow:0 4px 15px rgba(0,0,0,0.5);"><br>` : '';
    document.getElementById('detailContent').innerHTML = (post.isRich ? post.content : post.content.replace(/\n/g, '<br>'));
    
    // UI 업데이트 (투표상태 반영)
    updateVoteUI(post);

    renderComments(post);

    // 본인 글이거나 admin일 경우 삭제 버튼 표시
    if (post.author === currentUser || currentUser === 'admin') {
        document.getElementById('authorActions').style.display = 'flex';
    } else {
        document.getElementById('authorActions').style.display = 'none';
    }
    
    renderBoard(); // 뒷 배경 리스트(조회수) 즉시 반영
    detailModal.style.display = 'block';
};

window.closeDetailModal = function() {
    detailModal.style.display = 'none';
    currentOpenPostId = null;
    document.getElementById('commentForm').reset();
};

// -- 투표 (추천/비추천) 커스텀 토글 시스템 --
let likedPosts = JSON.parse(localStorage.getItem('liked_posts')) || []; 
let dislikedPosts = JSON.parse(localStorage.getItem('disliked_posts')) || []; 

function updateVoteUI(post) {
    if(!post.dislikes) post.dislikes = 0; // 하위호환 대비
    document.getElementById('btnLikeCount').innerText = post.likes;
    document.getElementById('detailLikes').innerText = post.likes;
    document.getElementById('btnDislikeCount').innerText = post.dislikes;
    document.getElementById('detailDislikes').innerText = post.dislikes;
    
    // 버튼 활성화(파란불/빨간불) 클래스 조절
    document.getElementById('likeBtn').classList.toggle('active', likedPosts.includes(post.id));
    document.getElementById('dislikeBtn').classList.toggle('active', dislikedPosts.includes(post.id));
}

window.toggleLike = function() {
    if(!currentOpenPostId) return;
    const post = boardPosts.find(p => p.id === currentOpenPostId);
    if(!post) return;

    if (likedPosts.includes(post.id)) {
        // 이미 추천 상태면 -> 취소
        post.likes--;
        likedPosts = likedPosts.filter(id => id !== post.id);
    } else {
        // 추천
        post.likes++;
        likedPosts.push(post.id);
        
        // 만약 비추천이 눌려있었다면 -> 비추천을 취소시킴 (둘 중 하나만 선택되도록 유도)
        if (dislikedPosts.includes(post.id)) {
            post.dislikes--;
            dislikedPosts = dislikedPosts.filter(id => id !== post.id);
        }
    }
    
    localStorage.setItem('liked_posts', JSON.stringify(likedPosts));
    localStorage.setItem('disliked_posts', JSON.stringify(dislikedPosts));
    savePosts();
    updateVoteUI(post);
    renderBoard();
};

window.toggleDislike = function() {
    if(!currentOpenPostId) return;
    const post = boardPosts.find(p => p.id === currentOpenPostId);
    if(!post) return;
    if(!post.dislikes) post.dislikes = 0;

    if (dislikedPosts.includes(post.id)) {
        // 이미 비추천 상태면 -> 취소
        post.dislikes--;
        dislikedPosts = dislikedPosts.filter(id => id !== post.id);
    } else {
        // 비추천
        post.dislikes++;
        dislikedPosts.push(post.id);
        
        // 반대편 추천이 눌려있었다면 -> 추천을 취소시킴
        if (likedPosts.includes(post.id)) {
            post.likes--;
            likedPosts = likedPosts.filter(id => id !== post.id);
        }
    }
    
    localStorage.setItem('liked_posts', JSON.stringify(likedPosts));
    localStorage.setItem('disliked_posts', JSON.stringify(dislikedPosts));
    savePosts();
    updateVoteUI(post);
    renderBoard();
};

window.deleteCurrentPost = function() {
    if(!currentOpenPostId) return;
    if(confirm('게시글을 완전히 삭제하시겠습니까? (복구 불가능)')) {
        boardPosts = boardPosts.filter(p => p.id !== currentOpenPostId);
        savePosts();
        renderBoard();
        closeDetailModal();
    }
};

// -- 댓글 시스템 (Comments) --
document.getElementById('commentForm').onsubmit = function(e) {
    e.preventDefault();
    if(!currentOpenPostId) return;

    const input = document.getElementById('commentInput');
    const txt = input.value;
    if(!txt) return;

    const post = boardPosts.find(p => p.id === currentOpenPostId);
    if(post) {
        if(!post.comments) post.comments = [];
        
        const now = new Date();
        const pad = n => n.toString().padStart(2, '0');
        const dateStr = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

        post.comments.push({
            author: currentUser,
            text: txt,
            date: dateStr
        });
        
        savePosts();
        input.value = '';
        renderComments(post);
        renderBoard(); 
    }
};

function renderComments(post) {
    const list = document.getElementById('commentsList');
    const cnt = document.getElementById('commentCount');
    
    list.innerHTML = "";
    if(!post.comments) post.comments = [];
    const cCount = post.comments.reduce((sum, c) => sum + 1 + (c.reply ? 1 : 0), 0);
    cnt.innerText = cCount;

    const isPostAuthor = (currentUser === post.author);

    const users = JSON.parse(localStorage.getItem('users_db') || '{}');

    post.comments.forEach((c, idx) => {
        // 댓글 쓴 사람의 닉네임
        const authorId = c.author ? c.author.trim() : '';
        const cNickname = (users[authorId] && users[authorId].nickname) ? users[authorId].nickname : authorId;
        // 댓글 쓴 사람이 본문 작성자인지 확인
        const isCommentAuthor = (authorId === (post.author ? post.author.trim() : '')) ? '<span class="c-author author-marker">글쓴이</span>' : '';
        const authorDisplay = isCommentAuthor || `<span class="c-author">${cNickname}</span>`;
        
        // 답글 버튼 (현재 로그인한 사람이 '게시글 작성자'이고, 아직 답글을 안 달았을 때만 노출)
        const replyBtn = (isPostAuthor && !c.reply) 
            ? `<button class="btn-reply" onclick="toggleReplyForm(${idx})">↳ 답글 달기</button>` 
            : '';
            
        // 로그인한 사람이 해당 댓글의 작성자면 수정/삭제 표시 | 어드민이면 삭제 허용
        const canEditComment = (c.author === currentUser);
        const canDeleteComment = (c.author === currentUser || currentUser === 'admin');
        
        let commentActions = '';
        if (canEditComment || canDeleteComment) {
            commentActions = `<div style="display:flex; gap:10px; margin-left:15px;">`;
            if (canEditComment) commentActions += `<span style="font-size:0.85rem; color:#94a3b8; cursor:pointer;" onclick="toggleEditComment(${idx})" onmouseover="this.style.color='#60a5fa'" onmouseout="this.style.color='#94a3b8'">수정</span>`;
            if (canDeleteComment) commentActions += `<span style="font-size:0.85rem; color:#ef4444; cursor:pointer;" onclick="deleteComment(${idx})" onmouseover="this.style.color='#f87171'" onmouseout="this.style.color='#ef4444'">삭제</span>`;
            commentActions += `</div>`;
        }

        // 기존에 달린 답글이 있다면 HTML 렌더링
        let replyHtml = '';
        if (c.reply) {
            const canEditReply = (post.author === currentUser);
            const canDeleteReply = (post.author === currentUser || currentUser === 'admin');
            let replyActions = '';
            if (canEditReply || canDeleteReply) {
                replyActions = `<div style="display:flex; gap:10px; margin-left:auto;">`;
                if (canEditReply) replyActions += `<span style="font-size:0.85rem; color:#94a3b8; cursor:pointer;" onclick="toggleEditReply(${idx})" onmouseover="this.style.color='#60a5fa'" onmouseout="this.style.color='#94a3b8'">수정</span>`;
                if (canDeleteReply) replyActions += `<span style="font-size:0.85rem; color:#ef4444; cursor:pointer;" onclick="deleteReply(${idx})" onmouseover="this.style.color='#f87171'" onmouseout="this.style.color='#ef4444'">삭제</span>`;
                replyActions += `</div>`;
            }

            replyHtml = `
                <div class="comment-reply">
                    <div class="comment-meta" style="display:flex; align-items:center;">
                        <span class="c-author author-marker" style="background:rgba(59,130,246,0.2);">글쓴이의 답글</span>
                        <span>${formatDate(c.reply.date)}</span>
                        ${replyActions}
                    </div>
                    <div class="comment-body" id="replyText_${idx}" style="color:#bfdbfe;">${c.reply.text}</div>
                    
                    <div id="replyEditBox_${idx}" style="display:none; margin-top:10px; gap:8px;">
                        <input type="text" id="replyEditInput_${idx}" value="${c.reply.text.replace(/"/g, '&quot;')}" style="flex:1; background:rgba(15,23,42,0.8); border:1px solid rgba(59,130,246,0.3); color:#bfdbfe; padding:8px 12px; border-radius:6px; outline:none; font-family:inherit;" onkeypress="if(event.key === 'Enter') saveEditReply(${idx})">
                        <button onclick="saveEditReply(${idx})" style="background:#3b82f6; color:#fff; border:none; padding:0 15px; border-radius:6px; cursor:pointer; font-weight:600; font-family:inherit;">저장</button>
                        <button onclick="toggleEditReply(${idx})" style="background:rgba(59,130,246,0.15); color:#93c5fd; border:none; padding:0 15px; border-radius:6px; cursor:pointer; font-family:inherit;">취소</button>
                    </div>
                </div>
            `;
        }
        
        const div = document.createElement('div');
        div.className = 'comment-item';
        div.innerHTML = `
            <div class="comment-meta" style="align-items: center; width:100%;">
                ${authorDisplay}
                <span>${formatDate(c.date)}</span>
                ${commentActions}
                ${replyBtn}
            </div>
            <div class="comment-body" id="commentText_${idx}">${c.text}</div>
            
            <div id="commentEditBox_${idx}" style="display:none; margin-top:10px; gap:8px;">
                <input type="text" id="commentEditInput_${idx}" value="${c.text.replace(/"/g, '&quot;')}" style="flex:1; background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.2); color:#fff; padding:8px 12px; border-radius:6px; outline:none; font-family:inherit;" onkeypress="if(event.key === 'Enter') saveEditComment(${idx})">
                <button onclick="saveEditComment(${idx})" style="background:#10b981; color:#fff; border:none; padding:0 15px; border-radius:6px; cursor:pointer; font-weight:600; font-family:inherit;">저장</button>
                <button onclick="toggleEditComment(${idx})" style="background:rgba(255,255,255,0.1); color:#cbd5e1; border:none; padding:0 15px; border-radius:6px; cursor:pointer; font-family:inherit;">취소</button>
            </div>
            
            <div id="replyForm_${idx}" class="reply-form-container">
                <input type="text" id="replyInput_${idx}" placeholder="작성하신 글쓴이의 답변을 남겨보세요..." onkeypress="if(event.key === 'Enter') submitReply(${idx})">
                <button onclick="submitReply(${idx})">등록</button>
            </div>
            
            ${replyHtml}
        `;
        list.appendChild(div);
    });
}

window.toggleReplyForm = function(idx) {
    const form = document.getElementById(`replyForm_${idx}`);
    // toggle display
    if (form.style.display === 'flex') {
        form.style.display = 'none';
    } else {
        form.style.display = 'flex';
        document.getElementById(`replyInput_${idx}`).focus();
    }
};

window.submitReply = function(idx) {
    if(!currentOpenPostId) return;
    const input = document.getElementById(`replyInput_${idx}`);
    const txt = input.value.trim();
    if(!txt) return;

    const post = boardPosts.find(p => p.id === currentOpenPostId);
    if(post && post.comments[idx]) {
        if(post.author !== currentUser) {
            alert("게시글 작성자만 답글을 달 수 있습니다.");
            return;
        }

        const now = new Date();
        const pad = n => n.toString().padStart(2, '0');
        const dateStr = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

        post.comments[idx].reply = {
            text: txt,
            date: dateStr
        };
        
        savePosts();
        renderComments(post);
        renderBoard(); // 배경 리스트 즉시 최신화 (댓글수 영향 대비)
    }
};

window.deleteComment = function(idx) {
    if(!currentOpenPostId) return;
    if(confirm('이 댓글을 정말 삭제하시겠습니까?')) {
        const post = boardPosts.find(p => p.id === currentOpenPostId);
        if(post && post.comments[idx]) {
            post.comments.splice(idx, 1);
            savePosts();
            renderComments(post);
            renderBoard();
        }
    }
};

window.toggleEditComment = function(idx) {
    const textDiv = document.getElementById(`commentText_${idx}`);
    const editBox = document.getElementById(`commentEditBox_${idx}`);
    if (editBox.style.display === 'none') {
        textDiv.style.display = 'none';
        editBox.style.display = 'flex';
        document.getElementById(`commentEditInput_${idx}`).focus();
    } else {
        textDiv.style.display = 'block';
        editBox.style.display = 'none';
    }
};

window.saveEditComment = function(idx) {
    if(!currentOpenPostId) return;
    const post = boardPosts.find(p => p.id === currentOpenPostId);
    if(post && post.comments[idx]) {
        const newVal = document.getElementById(`commentEditInput_${idx}`).value.trim();
        if(newVal) {
            post.comments[idx].text = newVal;
            savePosts();
            renderComments(post);
        }
    }
};

window.deleteReply = function(idx) {
    if(!currentOpenPostId) return;
    if(confirm('이 답글을 정말 삭제하시겠습니까?')) {
        const post = boardPosts.find(p => p.id === currentOpenPostId);
        if(post && post.comments[idx] && post.comments[idx].reply) {
            delete post.comments[idx].reply; // 객체 자체에서 프로퍼티 제거
            savePosts();
            renderComments(post);
        }
    }
};

window.toggleEditReply = function(idx) {
    const textDiv = document.getElementById(`replyText_${idx}`);
    const editBox = document.getElementById(`replyEditBox_${idx}`);
    if (editBox.style.display === 'none') {
        textDiv.style.display = 'none';
        editBox.style.display = 'flex';
        document.getElementById(`replyEditInput_${idx}`).focus();
    } else {
        textDiv.style.display = 'block';
        editBox.style.display = 'none';
    }
};

window.saveEditReply = function(idx) {
    if(!currentOpenPostId) return;
    const post = boardPosts.find(p => p.id === currentOpenPostId);
    if(post && post.comments[idx] && post.comments[idx].reply) {
        const newVal = document.getElementById(`replyEditInput_${idx}`).value.trim();
        if(newVal) {
            post.comments[idx].reply.text = newVal;
            savePosts();
            renderComments(post);
        }
    }
};

// 백그라운드 클릭 모달 닫기
window.onclick = function(e) {
    if (e.target == detailModal) closeDetailModal();
};

document.addEventListener('DOMContentLoaded', () => {
    const richEditor = document.getElementById('richEditor');

    // 1. 게시판 그려주기
    renderBoard();

    // 2. 메인 홈 화면 등에서 '최근 게시글'을 클릭하여 ?id=X 파라미터로 넘어왔을 경우 즉시 해당 게시글 뷰어 자동 오픈
    const urlParams = new URLSearchParams(window.location.search);
    const postIdStr = urlParams.get('id');
    if (postIdStr) {
        const targetId = parseInt(postIdStr, 10);
        if (!isNaN(targetId)) {
            // 모달 오픈 전 해당 배열이 실제로 존재하는지 꼼꼼히 확인
            const postExists = boardPosts.find(p => p.id === targetId);
            if(postExists) {
                openPostDetail(targetId);
            }
        }
        // 주소창 지저분한 것 (파라미터 찌꺼기) 지워서 URL 깔끔하게 미관 유지 (선택사항)
        window.history.replaceState({}, document.title, window.location.pathname);
    }
    
    if (richEditor) {
        bindInlineImageSelection(richEditor);

        richEditor.addEventListener('click', (e) => {
            if (e.target.tagName === 'IMG') {
                selectInlineImage(e.target);
                return;
            }
            clearSelectedInlineImage();
        });

        richEditor.addEventListener('input', () => {
            const imageCount = richEditor.querySelectorAll('img').length;
            const textLength = richEditor.textContent.trim().length;
            setEditorStatus(`본문 ${textLength}자, 이미지 ${imageCount}장`);
        });
    }
});
