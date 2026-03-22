// mountain.js
let map;
let markers = [];
const mountainApi = (window.APP_CONFIG && typeof window.APP_CONFIG.api === 'function')
    ? window.APP_CONFIG.api
    : (path) => path;

const initialMountains = [
    {
        id: "m_1",
        name: "한라산 백록담",
        lat: 33.3614,
        lng: 126.5298,
        alt: "1,947m",
        date: "2023-10-15",
        members: "admin, 철수",
        desc: "날씨가 너무 맑아서 백록담 바닥까지 선명하게 보였습니다. 왕복 9시간의 눈송이 가득했던 최고의 등산!",
        photo: "https://images.unsplash.com/photo-1542401886-65d6c61db217?q=80&w=800&auto=format&fit=crop"
    },
    {
        id: "m_2",
        name: "지리산 천왕봉",
        lat: 35.3369,
        lng: 127.7297,
        alt: "1,915m",
        date: "2024-01-01",
        members: "친구들 전원",
        desc: "새해 일출을 보러 야간 산행을 했습니다. 춥지만 평생 잊지 못할 웅장한 아침 해를 보았습니다.",
        photo: "https://images.unsplash.com/photo-1518098268026-4e89f1a2cd8e?q=80&w=800&auto=format&fit=crop"
    }
];

function getMountains() {
    let mtns = localStorage.getItem('mountains_db');
    if (!mtns) {
        localStorage.setItem('mountains_db', JSON.stringify(initialMountains));
        return initialMountains;
    }
    return JSON.parse(mtns);
}

document.addEventListener('DOMContentLoaded', () => {
    // 한반도 전체가 보일 수 있도록 중앙 좌표를 약간 북쪽으로 상향
    const koreaCenter = [38.0, 127.5];
    
    // 대한민국+북한 전체가 포함되도록 지도 이동 및 축소 한계(Boundary) 확장
    const southWest = L.latLng(33.0, 124.0); // 백령도/제주도 서측 여유 범위
    const northEast = L.latLng(43.5, 132.0); // 북한 최북단 및 독도 동측 여유 범위
    const koreaBounds = L.latLngBounds(southWest, northEast);

    // Create map limits
    map = L.map('map', {
        center: koreaCenter,
        zoom: 6, // 전체가 한눈에 들어오도록 기본 축적치 조정
        minZoom: 6, // 북한까지 보이려면 더 넓게 축소되어야 함
        maxBounds: koreaBounds,
        maxBoundsViscosity: 1.0 // 한반도 영역에 완전히 고정
    });

    // 밝은 한국형 산악 지형도 타일 (등산로, 고도, 완벽한 한국어 텍스트 지원)
    L.tileLayer('https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}&hl=ko', {
        attribution: '&copy; Google Maps Terrain',
        maxZoom: 18
    }).addTo(map);

    // Right Click Context Menu Feature
    const mapContextMenu = document.getElementById('mapContextMenu');
    
    map.on('contextmenu', function(e) {
        window.contextMenuLatLng = e.latlng;
        mapContextMenu.style.display = 'block';
        mapContextMenu.style.left = e.originalEvent.pageX + 'px';
        mapContextMenu.style.top = e.originalEvent.pageY + 'px';
    });

    document.addEventListener('click', function(e) {
        if(mapContextMenu && mapContextMenu.style.display === 'block') {
            mapContextMenu.style.display = 'none';
        }
    });

    map.on('dragstart', function() {
        if(mapContextMenu) mapContextMenu.style.display = 'none';
    });

    // Zoom 기반 스케일 조정 (화면 확대/축소 시 팝업 크기 조절)
    function updatePopupScale() {
        const currentZoom = map.getZoom();
        // Zoom 7 -> ~0.75 scale | Zoom 18 -> ~1.4 scale
        let scale = 0.75 + ((currentZoom - 7) / 11) * 0.65;
        scale = Math.max(0.6, Math.min(scale, 1.4));
        document.documentElement.style.setProperty('--map-zoom-scale', scale);
    }
    
    map.on('zoomend', updatePopupScale);
    updatePopupScale(); // 초기 랜더링 축척

    renderMarkers();
});

function renderMarkers() {
    // clear existing markers
    markers.forEach(m => map.removeLayer(m));
    markers = [];

    const mountains = getMountains();

    mountains.forEach(mtn => {
        // Red Map Marker for Leaflet
        const customIcon = L.icon({
            iconUrl: 'https://cdn.rawgit.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
        });

        const marker = L.marker([parseFloat(mtn.lat), parseFloat(mtn.lng)], { icon: customIcon }).addTo(map);

        // 닉네임 처리 (참여인원이 콤마로 구분된 경우 처리)
        const users = JSON.parse(localStorage.getItem('users_db') || '{}');
        const getDisplayName = (id) => {
            const trimmedId = id ? id.trim() : '';
            return (users[trimmedId] && users[trimmedId].nickname) ? users[trimmedId].nickname : trimmedId;
        };
        const memberDisplay = mtn.members.split(',').map(m => getDisplayName(m)).join(', ');

        // Hover Tooltip UI Design
        const contentString = `
            <div class="info-window">
                ${mtn.photo ? `<img src="${mtn.photo}" alt="${mtn.name}">` : ''}
                <div class="info-content">
                    <h3>⛰️ ${mtn.name}</h3>
                    <div class="info-grid">
                        <span class="label">고도</span><span class="val">${mtn.alt}</span>
                        <span class="label">등산일</span><span class="val">${mtn.date}</span>
                        <span class="label">참여인원</span><span class="val">${memberDisplay}</span>
                    </div>
                    <div class="info-desc">${mtn.desc}</div>
                    ${localStorage.getItem('current_user') === 'admin' ? 
                        `<button class="btn-delete-marker" onclick="deleteMountain('${mtn.id}')">기록 강제 삭제 ⛔</button>` 
                        : ''}
                </div>
            </div>
        `;

        // Bind Leaflet popup with interactive behavior
        marker.bindPopup(contentString);

        // Toggle popup smoothly on hover (and keep it open if interaction is needed)
        marker.on('mouseover', function (e) {
            this.openPopup();
        });

        markers.push(marker);
    });
}

window.deleteMountain = function(id) {
    if(confirm('이 등산 기록을 정말 삭제하시겠습니까? (삭제하면 지도 핀이 영구 삭제됩니다)')) {
        const mountains = getMountains();
        const updated = mountains.filter(m => m.id !== id);
        localStorage.setItem('mountains_db', JSON.stringify(updated));
        
        map.closePopup();
        renderMarkers();
    }
};

// -- Modal Logic & Drag and Drop for Photo --
const modal = document.getElementById('mountainModal');

window.handleContextMenuClick = function() {
    const contextMenu = document.getElementById('mapContextMenu');
    contextMenu.style.display = 'none';
    
    if(window.contextMenuLatLng) {
        openAddModal();
        document.getElementById('mLat').value = window.contextMenuLatLng.lat.toFixed(6);
        document.getElementById('mLng').value = window.contextMenuLatLng.lng.toFixed(6);
        window.contextMenuLatLng = null; // reset
    }
};

window.openAddModal = function() {
    modal.style.display = 'block';
    document.getElementById('mDate').valueAsDate = new Date(); // default today
};

window.closeAddModal = function() {
    modal.style.display = 'none';
    document.getElementById('mountainForm').reset();
    document.getElementById('photoPreview').style.display = 'none';
    document.getElementById('dropText').style.display = 'block';
};

window.onclick = function(event) {
    if (event.target == modal) {
        closeAddModal();
    }
};

// Form submission to create new marker on Leaflet map
document.getElementById('mountainForm').onsubmit = (e) => {
    e.preventDefault();
    const mountains = getMountains();
    const newId = 'm_' + Date.now();
    
    mountains.push({
        id: newId,
        name: document.getElementById('mName').value,
        lat: document.getElementById('mLat').value,
        lng: document.getElementById('mLng').value,
        alt: document.getElementById('mAlt').value,
        date: document.getElementById('mDate').value,
        members: document.getElementById('mMembers').value,
        desc: document.getElementById('mDesc').value,
        photo: document.getElementById('photoPreview').src || document.getElementById('mPhoto').value
    });
    
    localStorage.setItem('mountains_db', JSON.stringify(mountains));
    renderMarkers();
    closeAddModal();
    
    // Leaflet smooth flyTo animation
    map.flyTo([parseFloat(document.getElementById('mLat').value), parseFloat(document.getElementById('mLng').value)], 11, {
        animate: true,
        duration: 1.5
    });
};

// Drag and drop photo setup
const dropZone = document.getElementById('photoDropZone');
const photoInput = document.getElementById('mPhoto');
const preview = document.getElementById('photoPreview');
const dropText = document.getElementById('dropText');

photoInput.addEventListener('input', (e) => {
    if(e.target.value) {
        preview.src = e.target.value;
        preview.style.display = 'block';
        dropText.style.display = 'none';
    } else {
        preview.src = '';
        preview.style.display = 'none';
        dropText.style.display = 'block';
    }
});

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});
dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});
dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        const file = e.dataTransfer.files[0];
        const reader = new FileReader();
        reader.onload = function(evt) {
            photoInput.value = ''; // clear text URL if dragging photo
            preview.src = evt.target.result; // Base64 encoding
            preview.style.display = 'block';
            dropText.style.display = 'none';
        }
        reader.readAsDataURL(file);
    }
});

// -- Region Masking Logic --
let regionMaskLayer = null;
let geoJsonData = null;

// 백그라운드에서 최신 SK 행정구역 GeoJSON 에셋 불러오기
fetch('https://raw.githubusercontent.com/southkorea/southkorea-maps/master/kostat/2013/json/skorea_provinces_geo_simple.json')
    .then(res => res.json())
    .then(data => { geoJsonData = data; })
    .catch(e => console.error("GeoJSON Load Error:", e));

window.filterRegion = function(regionGroup) {
    // 버튼 UI 상태 전환
    document.querySelectorAll('.region-btn').forEach(btn => {
        btn.classList.remove('active');
        if(btn.textContent.includes(regionGroup) || btn.getAttribute('onclick').includes(regionGroup)) {
            btn.classList.add('active');
        }
    });

    if (regionMaskLayer) {
        map.removeLayer(regionMaskLayer);
        regionMaskLayer = null;
    }

    if (regionGroup === '전체') {
        const southWest = L.latLng(33.0, 124.0);
        const northEast = L.latLng(43.5, 132.0);
        map.flyToBounds(L.latLngBounds(southWest, northEast), {duration: 1.5});
        return;
    }

    if (!geoJsonData) {
        alert("지도 모양 데이터를 불러오는 중입니다. 1~2초 뒤에 다시 눌러주세요.");
        return;
    }

    // 그룹에 맞는 실제 GeoJSON 행정구역 이름 변환
    const regionNames = [];
    if(regionGroup === '서울') regionNames.push('서울특별시');
    if(regionGroup.includes('경기')) regionNames.push('경기도', '인천광역시');
    if(regionGroup === '강원') regionNames.push('강원도');
    if(regionGroup.includes('충청')) regionNames.push('충청북도', '충청남도', '대전광역시', '세종특별자치시');
    if(regionGroup.includes('전라')) regionNames.push('전라북도', '전라남도', '광주광역시');
    if(regionGroup.includes('경상')) regionNames.push('경상북도', '경상남도', '부산광역시', '대구광역시', '울산광역시');
    if(regionGroup === '제주') regionNames.push('제주특별자치도');

    // GeoJSON 피처 매칭
    const matchingFeatures = geoJsonData.features.filter(f => regionNames.includes(f.properties.name));
    if (matchingFeatures.length === 0) return;

    // 구멍 뚫린 거대 폴리곤(마스크) 생성
    // 1. 외곽(전세계 크기 박스) 데이터
    const outerRing = [
        [90, -180],
        [90, 180],
        [-90, 180],
        [-90, -180]
    ];

    let holes = [];
    let combinedBounds = L.latLngBounds();

    matchingFeatures.forEach(feature => {
        // 2. 구멍 파기 (GeoJSON: Lng, Lat -> Leaflet: Lat, Lng 변환)
        if (feature.geometry.type === 'Polygon') {
            feature.geometry.coordinates.forEach(ring => {
                holes.push(ring.map(c => [c[1], c[0]]));
            });
        } else if (feature.geometry.type === 'MultiPolygon') {
            feature.geometry.coordinates.forEach(poly => {
                poly.forEach(ring => {
                    holes.push(ring.map(c => [c[1], c[0]]));
                });
            });
        }
        // 3. 구역 줌을 위한 폴리곤 바운더리 수집
        const tempLayer = L.geoJSON(feature);
        combinedBounds.extend(tempLayer.getBounds());
    });

    regionMaskLayer = L.polygon([outerRing, ...holes], {
        color: '#60a5fa',     // 잘려나간 구역(선택구역)의 테두리 색상
        weight: 3,
        fillColor: '#0c111c', // 검은 틴트 필터 효과
        fillOpacity: 0.85,    // 확 어두워지는 불투명도
        interactive: false    // 마스크 투시 클릭 인가 (어두운 곳 아래 마커 클릭 가능)
    }).addTo(map);

    // 해당 지역이 꽉 차보이게 부드러운 Zoom In
    map.flyToBounds(combinedBounds, { padding: [50, 50], duration: 1.5 });
};
// -- Mountain Board Logic --
let mountainPosts = JSON.parse(localStorage.getItem('mountain_posts') || '[]');

window.openMountainWriteModal = function() {
    document.getElementById('mountainWriteModal').style.display = 'block';
};

window.closeMountainWriteModal = function() {
    document.getElementById('mountainWriteModal').style.display = 'none';
    document.getElementById('mountainWriteForm').reset();
    document.getElementById('mtImagePreview').style.display = 'none';
    document.getElementById('mtImageDropText').style.display = 'block';
    window.uploadedMtImage = '';
};

const mtDropZone = document.getElementById('mtImageDropZone');
const mtFileInput = document.getElementById('mtImageFile');
const mtPreview = document.getElementById('mtImagePreview');
const mtDropText = document.getElementById('mtImageDropText');
window.uploadedMtImage = '';

if(mtDropZone) {
    mtDropZone.onclick = () => mtFileInput.click();
    mtDropZone.addEventListener('dragover', (e) => { e.preventDefault(); mtDropZone.style.borderColor = '#10b981'; });
    mtDropZone.addEventListener('dragleave', () => { mtDropZone.style.borderColor = 'rgba(255,255,255,0.2)'; });
    mtDropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        mtDropZone.style.borderColor = 'rgba(255,255,255,0.2)';
        if(e.dataTransfer.files.length) handleMtImage(e.dataTransfer.files[0]);
    });
    mtFileInput.addEventListener('change', (e) => {
        if(e.target.files.length) handleMtImage(e.target.files[0]);
    });
}

async function handleMtImage(file) {
    if(!file.type.startsWith('image/')) return;
    mtDropText.innerHTML = '클라우드 업로드 중... ⏳';
    
    const formData = new FormData();
    formData.append('file', file);
    try {
        const res = await fetch(mountainApi('/api/upload'), {
            method: 'POST', body: formData
        });
        const data = await res.json();
        if(data.success) {
            window.uploadedMtImage = data.url;
            mtPreview.innerHTML = `<img src="${data.url}" style="max-height:200px; border-radius:8px;">`;
            mtPreview.style.display = 'block';
            mtDropText.style.display = 'none';
        } else {
            alert('업로드 실패: ' + data.error);
            mtDropText.innerHTML = '📸 사진을 드래그하거나 클릭하세요';
        }
    } catch(e) {
        alert('서버 연결 실패');
        mtDropText.innerHTML = '📸 사진을 드래그하거나 클릭하세요';
    }
}

document.getElementById('mountainWriteForm').onsubmit = (e) => {
    e.preventDefault();
    const title = document.getElementById('mtTitle').value;
    const content = document.getElementById('mtContent').value;
    const author = localStorage.getItem('current_user') || '익명';
    
    const newPost = {
        id: Date.now(),
        title,
        content,
        author,
        image: window.uploadedMtImage,
        date: new Date().toLocaleString('ko-KR')
    };
    
    mountainPosts.unshift(newPost);
    localStorage.setItem('mountain_posts', JSON.stringify(mountainPosts));
    renderMountainBoard();
    closeMountainWriteModal();
};

function renderMountainBoard() {
    const grid = document.getElementById('mountainBoardGrid');
    if(!grid) return;
    grid.innerHTML = '';
    
    if(mountainPosts.length === 0) {
        grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: #94a3b8; padding: 40px;">첫 산행기를 작성해보세요!</div>';
        return;
    }
    
    mountainPosts.forEach(post => {
        const users = JSON.parse(localStorage.getItem('users_db') || '{}');
        const authorId = post.author ? post.author.trim() : '';
        const authorDisplayName = (users[authorId] && users[authorId].nickname) ? users[authorId].nickname : authorId;

        const card = document.createElement('div');
        card.style.background = 'rgba(30, 41, 59, 0.6)';
        card.style.border = '1px solid rgba(255,255,255,0.1)';
        card.style.borderRadius = '16px';
        card.style.overflow = 'hidden';
        card.style.cursor = 'pointer';
        card.style.transition = '0.3s';
        card.onmouseover = () => { card.style.transform = 'translateY(-5px)'; card.style.borderColor = '#10b981'; };
        card.onmouseout = () => { card.style.transform = 'none'; card.style.borderColor = 'rgba(255,255,255,0.1)'; };
        card.onclick = () => openMtDetail(post);
        
        card.innerHTML = `
            ${post.image ? `<img src="${post.image}" style="width:100%; height:200px; object-fit:cover;">` : '<div style="width:100%; height:200px; background:#0f172a; display:flex; align-items:center; justify-content:center; color:#334155; font-size:3rem;">🏞️</div>'}
            <div style="padding: 20px;">
                <h3 style="margin: 0 0 10px 0; color: #fff; font-size: 1.15rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${post.title}</h3>
                <div style="display: flex; justify-content: space-between; align-items: center; color: #94a3b8; font-size: 0.85rem;">
                    <span>👤 ${authorDisplayName}</span>
                    <span>${post.date.split(' ')[0]}</span>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

window.openMtDetail = function(post) {
    const modal = document.getElementById('mtDetailModal');
    const content = document.getElementById('mtDetailContent');
    modal.style.display = 'block';
    
    const users = JSON.parse(localStorage.getItem('users_db') || '{}');
    const authorDisplayName = (users[post.author] && users[post.author].nickname) ? users[post.author].nickname : post.author;

    content.innerHTML = `
        <h2 style="margin-bottom:10px;">${post.title}</h2>
        <div style="color:#94a3b8; margin-bottom:20px; font-size:0.9rem; display:flex; gap:15px;">
            <span>👤 작성자: ${authorDisplayName}</span>
            <span>📅 날짜: ${post.date}</span>
        </div>
        ${post.image ? `<img src="${post.image}" style="width:100%; max-height:500px; object-fit:contain; border-radius:12px; margin-bottom:20px; background:#000;">` : ''}
        <div style="line-height:1.7; font-size:1.05rem; white-space:pre-wrap; color:#e2e8f0;">${post.content}</div>
        
        ${(localStorage.getItem('current_user') === post.author || localStorage.getItem('current_user') === 'admin') ? 
            `<button onclick="deleteMtPost(${post.id})" style="margin-top:30px; background:rgba(239, 68, 68, 0.1); color:#f87171; border:1px solid rgba(239,68,68,0.2); padding:10px 20px; border-radius:8px; cursor:pointer;">삭제하기</button>` : ''}
    `;
};

window.closeMtDetailModal = function() {
    document.getElementById('mtDetailModal').style.display = 'none';
};

window.deleteMtPost = function(id) {
    if(confirm('이 산행기 기록을 삭제하시겠습니까?')) {
        mountainPosts = mountainPosts.filter(p => p.id !== id);
        localStorage.setItem('mountain_posts', JSON.stringify(mountainPosts));
        renderMountainBoard();
        closeMtDetailModal();
    }
};

// 페이지 로드 시 게시판 렌더링
window.addEventListener('load', renderMountainBoard);
