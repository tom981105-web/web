// mypage.js

document.addEventListener('DOMContentLoaded', () => {
    const currentUser = localStorage.getItem('current_user');
    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // 초기 닉네임 로드
    const users = JSON.parse(localStorage.getItem('users_db') || '{}');
    const userData = users[currentUser];
    if (userData && userData.nickname) {
        document.getElementById('nicknameInput').value = userData.nickname;
    }
});

function updateNickname() {
    const currentUser = localStorage.getItem('current_user');
    const newNickname = document.getElementById('nicknameInput').value.trim();
    
    if (!newNickname) {
        alert('닉네임을 입력해주세요.');
        return;
    }

    if (newNickname.length < 2) {
        alert('닉네임은 최소 2자 이상이어야 합니다.');
        return;
    }

    const users = JSON.parse(localStorage.getItem('users_db') || '{}');
    if (users[currentUser]) {
        users[currentUser].nickname = newNickname;
        localStorage.setItem('users_db', JSON.stringify(users));
        alert('닉네임이 성공적으로 변경되었습니다!');
        
        // 헤더 갱신을 위해 메인으로 이동하거나 새로고침 제안
        if(confirm('변경된 닉네임을 즉시 적용하시겠습니까? (메인으로 이동합니다)')) {
            window.location.href = 'index.html';
        }
    }
}

function updatePassword() {
    const currentUser = localStorage.getItem('current_user');
    const currentPw = document.getElementById('currentPw').value;
    const newPw = document.getElementById('newPw').value;
    const confirmPw = document.getElementById('confirmNewPw').value;

    if (!currentPw || !newPw || !confirmPw) {
        alert('모든 필드를 입력해주세요.');
        return;
    }

    if (newPw.length < 4) {
        alert('새 비밀번호는 최소 4자 이상이어야 합니다.');
        return;
    }

    if (newPw !== confirmPw) {
        alert('새 비밀번호가 일치하지 않습니다.');
        return;
    }

    const users = JSON.parse(localStorage.getItem('users_db') || '{}');
    if (users[currentUser]) {
        if (users[currentUser].password !== currentPw) {
            alert('현재 비밀번호가 올바르지 않습니다.');
            return;
        }

        if (currentPw === newPw) {
            alert('기존 비밀번호와 동일한 비밀번호로 변경할 수 없습니다.');
            return;
        }

        // 업데이트
        users[currentUser].password = newPw;
        localStorage.setItem('users_db', JSON.stringify(users));
        alert('비밀번호가 성공적으로 변경되었습니다! 보안을 위해 다시 로그인해주세요.');
        
        // 로그아웃 처리
        logout();
    }
}
