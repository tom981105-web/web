// auth.js

// 기존의 단일 초대코드 대신 배열 관리 적용
function getInviteCodes() {
    let codes = localStorage.getItem('invite_codes');
    if (!codes) {
        codes = ['FRIENDS2026']; // 초기 기본 코드
        localStorage.setItem('invite_codes', JSON.stringify(codes));
        return codes;
    }
    return JSON.parse(codes);
}

function checkAuth() {
    const currentUser = localStorage.getItem('current_user');
    const pathname = window.location.pathname.toLowerCase();
    const isLoginPage =
        pathname.endsWith('/login') ||
        pathname.endsWith('/login.html');

    // 비로그인 사용자는 로그인 페이지로
    if (!currentUser && !isLoginPage) {
        window.location.href = 'login.html';
    }

    // 이미 로그인한 사용자가 로그인 페이지에 들어가면 메인으로
    if (currentUser && isLoginPage) {
        window.location.href = 'index.html';
    }

    // 승인 대기 중인 사용자는 자유게시판 등 접근 제한
    if (currentUser) {
        try {
            const users = JSON.parse(localStorage.getItem('users_db') || '{}');
            const userKey = Object.keys(users).find(k => k.toLowerCase() === currentUser.toLowerCase());
            const user = userKey ? users[userKey] : null;
            
            const isAdmin = (currentUser.toLowerCase() === 'admin' || (user && user.isAdmin));
            const isRestrictedPage = window.location.pathname.includes('board.html') || 
                                     window.location.pathname.includes('mypage.html') ||
                                     window.location.pathname.includes('mountain.html') ||
                                     window.location.pathname.includes('ai.html');

            if (currentUser.toLowerCase() !== 'admin' && user && user.status !== 'regular' && !isAdmin && isRestrictedPage) {
                alert("정회원 승인 후 이용 가능합니다. 관리자의 승인을 기다려주세요!");
                window.location.href = 'index.html';
            }
        } catch (e) {
            console.error('[Auth] 권한 체크 오류:', e);
        }
    }
}

function logout() {
    localStorage.removeItem('current_user');
    window.location.href = 'login.html';
}

function handleSignup(id, pw, code) {
    // 1. 패스워드 최소 4자 요건 확인
    if (pw.length < 4) {
        alert("비밀번호는 최소 4자 이상 입력해야 합니다.");
        return false;
    }

    // 2. 초대 코드 유효성 검사
    const validCodes = getInviteCodes();
    const codeIndex = validCodes.indexOf(code);
    if (codeIndex === -1) {
        alert("초대 코드가 일치하지 않습니다. 유효한 코드를 입력하세요.");
        return false;
    }

    // 3. 중복 아이디 처리 (alert 개선)
    const users = JSON.parse(localStorage.getItem('users_db') || '{}');
    if (users[id]) {
        alert("이미 존재하는 아이디입니다. 다른 아이디를 사용해주세요.");
        return false;
    }

    // 4. 저장 (무제한 가입 모드 옵션 확인)
    const reuseCodes = localStorage.getItem('settings_reuse_code') === 'true';
    
    users[id] = { 
        password: pw,
        status: 'pending', // 기본 상태는 승인 대기
        signupDate: new Date().toLocaleString('ko-KR')
    };
    localStorage.setItem('users_db', JSON.stringify(users));
    
    // 무제한 모드가 아닐 때만 코드 폐기
    if (!reuseCodes) {
        validCodes.splice(codeIndex, 1);
        localStorage.setItem('invite_codes', JSON.stringify(validCodes));
    }

    alert("가입이 성공적으로 완료되었습니다! 방금 만든 계정으로 로그인해주세요.");
    return true;
}

function handleLogin(id, pw) {
    const users = JSON.parse(localStorage.getItem('users_db') || '{}');
    if (users[id] && users[id].password === pw) {
        localStorage.setItem('current_user', id);

        // 최근 접속 기록 갱신
        users[id].lastLogin = new Date().toLocaleString('ko-KR');
        localStorage.setItem('users_db', JSON.stringify(users));

        window.location.href = 'index.html';
        return true;
    } else {
        alert("아이디 또는 비밀번호가 틀렸습니다.");
        return false;
    }
}

function injectLogoutButton() {
    try {
        const currentUser = localStorage.getItem('current_user');
        if (currentUser) {
            const header = document.querySelector('.banner') || document.querySelector('.page-header');
            if (header) {
                header.style.position = 'relative'; 
                const userDiv = document.createElement('div');
                userDiv.style.position = 'absolute';
                userDiv.style.top = '25px';
                userDiv.style.right = '25px';
                userDiv.style.display = 'flex';
                userDiv.style.alignItems = 'center';
                userDiv.style.zIndex = '100';

                let myPageBtnHtml = '';
                const users = JSON.parse(localStorage.getItem('users_db') || '{}');
                const userKey = Object.keys(users).find(k => k.toLowerCase() === currentUser.toLowerCase());
                const userObj = userKey ? users[userKey] : {};
                
                const isAdmin = (currentUser.toLowerCase() === 'admin' || userObj.isAdmin);
                const isRegular = (isAdmin || userObj.status === 'regular');

                console.log(`[Auth] 현재 사용자: ${currentUser}, 권한: ${isAdmin ? 'Admin' : (isRegular ? 'Regular' : 'Pending')}`);
                if (!userKey) console.warn(`[Auth] users_db에서 '${currentUser}'를 찾을 수 없습니다.`);

                if (isAdmin) {
                    myPageBtnHtml = `<a href="admin.html" style="color:#fcd34d; font-size:0.9rem; margin-right:15px; font-weight:600; text-decoration:none; padding: 6px 12px; border: 1px solid #fcd34d; border-radius: 8px; transition: 0.2s;" onmouseover="this.style.background='rgba(252,211,77,0.1)'" onmouseout="this.style.background='transparent'">👑 관리자 마이페이지</a>`;
                } else if (isRegular) {
                    myPageBtnHtml = `<a href="mypage.html" style="color:#60a5fa; font-size:0.9rem; margin-right:15px; font-weight:600; text-decoration:none; padding: 6px 12px; border: 1px solid #60a5fa; border-radius: 8px; transition: 0.2s;" onmouseover="this.style.background='rgba(96,165,250,0.1)'" onmouseout="this.style.background='transparent'">👤 마이페이지</a>`;
                } else {
                    myPageBtnHtml = `
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span style="color:#94a3b8; font-size:0.85rem; background:rgba(255,255,255,0.05); padding:6px 12px; border-radius:8px; border:1px solid rgba(255,255,255,0.1);">⏳ 승인 대기 중</span>
                            <button onclick="window.forceSync().then(r => r && location.reload())" style="background:none; border:none; color:#60a5fa; cursor:pointer; font-size:0.8rem; text-decoration:underline; padding:0;">(새로고침 🔄)</button>
                        </div>
                    `;
                }

                const displayName = userObj.nickname ? userObj.nickname : currentUser;

                userDiv.innerHTML = `
                    ${myPageBtnHtml}
                    <span style="color:#e2e8f0; font-size:0.95rem; margin-right:15px; font-weight:500;">👤 ${displayName}님</span>
                    <button onclick="logout()" style="background:rgba(239, 68, 68, 0.15); color:#f87171; border:1px solid rgba(239, 68, 68, 0.3); padding:6px 16px; border-radius:8px; cursor:pointer; font-weight:600; font-family:inherit; transition:all 0.2s;" onmouseover="this.style.background='rgba(239, 68, 68, 0.25)'" onmouseout="this.style.background='rgba(239, 68, 68, 0.15)'">로그아웃</button>
                `;
                header.appendChild(userDiv);
                console.log('[Auth] 로그인 버튼 주입 완료');
            }
        }
    } catch (e) {
        console.error('[Auth] 버튼 주입 오류:', e);
    }
}

// 스크립트가 로드되자마자 권한 체크 실행 (빠른 리다이렉트)
checkAuth();

// 페이지 렌더링 후 로그아웃 버튼 주입
if (!window.location.pathname.toLowerCase().endsWith('/login') &&
    !window.location.pathname.toLowerCase().endsWith('login.html')) {
    document.addEventListener('DOMContentLoaded', injectLogoutButton);
}
