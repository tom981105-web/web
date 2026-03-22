// sync.js
// 클라이언트(브라우저)의 로컬 저장소를 백엔드(서버) 데이터베이스와 완벽히 동기화하는 모듈
// 동기식 XHR을 사용하여 페이지 내의 다른 스크립트(.js)가 실행되기 전에 무조건 서버의 최신 데이터를 가져옵니다.

(function() {
    const api = (window.APP_CONFIG && typeof window.APP_CONFIG.api === 'function')
        ? window.APP_CONFIG.api
        : (path) => path;

    async function loadInitialSync() {
        try {
            const syncUrl = api('/api/sync') + '?t=' + Date.now();
            const res = await fetch(syncUrl, { cache: 'no-store' });

            if (!res.ok) {
                console.error('[Sync] 서버 응답 오류:', res.status);
                return;
            }

            const db = await res.json();
            console.log('[Sync] 서버에서 데이터를 성공적으로 가져왔습니다.');
            for (let key in db) {
                if (db[key] !== undefined && key !== 'current_user') {
                    let val = db[key];
                    if (typeof val !== 'string') val = JSON.stringify(val);
                    Storage.prototype.setItem.call(localStorage, key, val);
                }
            }
        } catch (e) {
            console.error('[Sync] 백엔드 서버 연결 실패. 로컬 모드로 동작합니다.', e);
        }
    }

    loadInitialSync();

    // localStorage.setItem 호출을 인터셉트(가로채기)하여 서버로도 데이터를 쏩니다.
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = function(key, value) {
        originalSetItem.apply(this, arguments);
        
        // 로그인 정보(current_user)는 서버로 보내지 않음
        if (key === 'current_user') return;

        // 서버 DB에도 비동기로 업데이트 요청 (추가/수정)
        fetch(api('/api/sync'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: key, value: value })
        }).catch(e => console.warn('백엔드 동기화 실패:', e));
    };

    // localStorage.removeItem 호출을 인터셉트하여 서버에서도 삭제
    const originalRemoveItem = localStorage.removeItem;
    localStorage.removeItem = function(key) {
        originalRemoveItem.apply(this, arguments);
        
        // 로그인 정보(current_user) 삭제 시 서버에 알리지 않음
        if (key === 'current_user') return;

        try {
            fetch(api('/api/sync'), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: key, value: null }),
                keepalive: true
            }).catch(e => console.warn('백엔드 삭제 동기화 실패:', e));
        } catch(e) {
            console.warn('백엔드 삭제 동기화 실패:', e);
        }
    };
    // 강제 동기화 함수 (비동기)
    window.forceSync = async function() {
        console.log('[Sync] 강제 동기화 시작...');
        try {
            const res = await fetch(api('/api/sync') + '?t=' + Date.now());
            if (res.ok) {
                const db = await res.json();
                for(let key in db) {
                    if(db[key] !== undefined && key !== 'current_user') {
                        let val = db[key];
                        if (typeof val !== 'string') val = JSON.stringify(val);
                        localStorage.setItem(key, val);
                    }
                }
                console.log('[Sync] 강제 동기화 완료');
                return true;
            }
        } catch(e) {
            console.error('[Sync] 강제 동기화 실패:', e);
        }
        return false;
    };
})();
