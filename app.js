const SUPABASE_URL = 'https://sryazkynbrkuajdeqbdh.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNyeWF6a3luYnJrdWFqZGVxYmRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQzNTUzMzQsImV4cCI6MjA4OTkzMTMzNH0.HhUscjPGxVGlSlutjioOICcYHM86wslTBFvoWLgbnPI';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const ILIGAN_CENTER = [8.2469, 124.2430];
const ILIGAN_BOUNDS = [
    [8.15, 124.15],
    [8.35, 124.35]
];

let map;
let markers = {};
let currentFilter = 'all';
let currentSearch = '';
let allLocations = [];

const markerIcons = {
    pending: L.divIcon({
        className: 'custom-marker',
        html: '<div class="marker-icon pending"></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 30]
    }),
    in_transit: L.divIcon({
        className: 'custom-marker',
        html: '<div class="marker-icon in-transit"></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 30]
    }),
    delivered: L.divIcon({
        className: 'custom-marker',
        html: '<div class="marker-icon delivered"></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 30]
    }),
    cancelled: L.divIcon({
        className: 'custom-marker',
        html: '<div class="marker-icon cancelled"></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 30]
    })
};

const mapLayers = {
    streets: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
    }),
    satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '&copy; Esri',
        maxZoom: 19
    }),
    dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CartoDB',
        maxZoom: 19
    })
};

function initMap() {
    map = L.map('map', {
        center: ILIGAN_CENTER,
        zoom: 13,
        maxBounds: ILIGAN_BOUNDS,
        minZoom: 11
    });

    mapLayers.streets.addTo(map);

    L.control.layers({
        'Streets': mapLayers.streets,
        'Satellite': mapLayers.satellite,
        'Dark': mapLayers.dark
    }).addTo(map);

    L.control.scale({ imperial: true, metric: true }).addTo(map);

    map.on('click', function(e) {
        openModal(null, e.latlng);
    });

    loadLocations();
}

async function loadLocations() {
    try {
        const { data, error } = await supabaseClient
            .from('locations')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        allLocations = data;
        filterAndRenderLocations();
    } catch (error) {
        console.error('Error loading locations:', error);
        alert('Failed to load locations');
    }
}

function filterAndRenderLocations() {
    let filtered = allLocations;
    
    if (currentFilter !== 'all') {
        filtered = filtered.filter(loc => loc.status === currentFilter);
    }
    
    if (currentSearch.trim() !== '') {
        const search = currentSearch.toLowerCase();
        filtered = filtered.filter(loc => 
            loc.name.toLowerCase().includes(search) ||
            (loc.description && loc.description.toLowerCase().includes(search)) ||
            (loc.recipient_name && loc.recipient_name.toLowerCase().includes(search))
        );
    }
    
    renderLocationList(filtered);
    renderMarkers(filtered);
}

function renderLocationList(locations) {
    const listContainer = document.getElementById('locationList');
    
    if (!locations || locations.length === 0) {
        listContainer.innerHTML = '<div class="empty-state">No locations found</div>';
        return;
    }
    
    listContainer.innerHTML = locations.map(loc => `
        <div class="location-item ${loc.status}" data-id="${loc.id}">
            <h3>${escapeHtml(loc.name)}</h3>
            <p>${escapeHtml(loc.description || 'No description')}</p>
            <span class="status-badge ${loc.status}">${loc.status.replace('_', ' ')}</span>
            <div class="actions">
                <button class="btn btn-primary btn-small" onclick="event.stopPropagation(); editLocation('${loc.id}')">Edit</button>
                <button class="btn btn-danger btn-small" onclick="event.stopPropagation(); deleteLocation('${loc.id}')">Delete</button>
            </div>
        </div>
    `).join('');

    document.querySelectorAll('.location-item').forEach(item => {
        item.addEventListener('click', () => {
            const id = item.dataset.id;
            const location = locations.find(l => l.id === id);
            if (location) {
                map.setView([location.latitude, location.longitude], 16);
                showPopup(location);
            }
        });
    });
}

function renderMarkers(locations) {
    Object.values(markers).forEach(marker => map.removeLayer(marker));
    markers = {};

    locations.forEach(loc => {
        const marker = createMarker(loc);
        markers[loc.id] = marker;
    });
}

function createMarker(loc) {
    const icon = markerIcons[loc.status] || markerIcons.pending;
    const marker = L.marker([loc.latitude, loc.longitude], { icon: icon }).addTo(map);
    
    marker.bindPopup(() => getPopupContent(loc), {
        maxWidth: 300
    });
    
    marker.on('click', () => {
        marker.setPopupContent(getPopupContent(loc));
    });
    
    return marker;
}

function getPopupContent(loc) {
    return `
        <div class="popup-content">
            <h3>${escapeHtml(loc.name)}</h3>
            <p><strong>Description:</strong> ${escapeHtml(loc.description || 'N/A')}</p>
            <p><strong>Status:</strong> <span class="status-badge ${loc.status}">${loc.status.replace('_', ' ')}</span></p>
            <p><strong>Recipient:</strong> ${escapeHtml(loc.recipient_name || 'N/A')}</p>
            <p><strong>Contact:</strong> ${escapeHtml(loc.recipient_contact || 'N/A')}</p>
            <p><strong>Coordinates:</strong> ${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}</p>
            <div class="popup-actions">
                <button class="btn btn-primary btn-small" onclick="editLocation('${loc.id}')">Edit</button>
                <button class="btn btn-danger btn-small" onclick="deleteLocation('${loc.id}')">Delete</button>
            </div>
        </div>
    `;
}

function showPopup(loc) {
    if (markers[loc.id]) {
        markers[loc.id].openPopup();
    }
}

function validateForm() {
    const name = document.getElementById('name').value.trim();
    const latitude = parseFloat(document.getElementById('latitude').value);
    const longitude = parseFloat(document.getElementById('longitude').value);
    const recipientContact = document.getElementById('recipientContact').value.trim();
    
    const errors = [];
    
    if (!name) {
        errors.push('Name is required');
    }
    
    if (isNaN(latitude) || latitude < 8.15 || latitude > 8.35) {
        errors.push('Latitude must be between 8.15 and 8.35 (Iligan City bounds)');
    }
    
    if (isNaN(longitude) || longitude < 124.15 || longitude > 124.35) {
        errors.push('Longitude must be between 124.15 and 124.35 (Iligan City bounds)');
    }
    
    if (recipientContact && !/^[\d\s\-\+\(\)]+$/.test(recipientContact)) {
        errors.push('Invalid contact number format');
    }
    
    if (errors.length > 0) {
        alert(errors.join('\n'));
        return false;
    }
    
    return true;
}

function openModal(location = null, coords = null) {
    const modal = document.getElementById('locationModal');
    const form = document.getElementById('locationForm');
    const title = document.getElementById('modalTitle');
    
    form.reset();
    document.getElementById('locationId').value = '';
    clearValidationErrors();
    
    if (location) {
        title.textContent = 'Edit Location';
        document.getElementById('locationId').value = location.id;
        document.getElementById('name').value = location.name;
        document.getElementById('description').value = location.description || '';
        document.getElementById('latitude').value = location.latitude;
        document.getElementById('longitude').value = location.longitude;
        document.getElementById('status').value = location.status;
        document.getElementById('recipientName').value = location.recipient_name || '';
        document.getElementById('recipientContact').value = location.recipient_contact || '';
    } else {
        title.textContent = 'Add Location';
        if (coords) {
            document.getElementById('latitude').value = coords.lat;
            document.getElementById('longitude').value = coords.lng;
        }
    }
    
    modal.style.display = 'block';
}

function clearValidationErrors() {
    document.querySelectorAll('.form-group').forEach(group => {
        group.classList.remove('error');
    });
}

function closeModal() {
    document.getElementById('locationModal').style.display = 'none';
}

async function saveLocation(e) {
    e.preventDefault();
    
    if (!validateForm()) {
        return;
    }
    
    const id = document.getElementById('locationId').value;
    const data = {
        name: document.getElementById('name').value.trim(),
        description: document.getElementById('description').value.trim(),
        latitude: parseFloat(document.getElementById('latitude').value),
        longitude: parseFloat(document.getElementById('longitude').value),
        status: document.getElementById('status').value,
        recipient_name: document.getElementById('recipientName').value.trim(),
        recipient_contact: document.getElementById('recipientContact').value.trim()
    };
    
    try {
        if (id) {
            const { error } = await supabaseClient
                .from('locations')
                .update(data)
                .eq('id', id);
            
            if (error) throw error;
            alert('Location updated successfully');
        } else {
            const { error } = await supabaseClient
                .from('locations')
                .insert([data]);
            
            if (error) throw error;
            alert('Location added successfully');
        }
        
        closeModal();
        loadLocations();
    } catch (error) {
        console.error('Error saving location:', error);
        alert('Failed to save location');
    }
}

async function editLocation(id) {
    try {
        const { data, error } = await supabaseClient
            .from('locations')
            .select('*')
            .eq('id', id)
            .single();
        
        if (error) throw error;
        
        openModal(data);
    } catch (error) {
        console.error('Error loading location:', error);
        alert('Failed to load location');
    }
}

async function deleteLocation(id) {
    if (!confirm('Are you sure you want to delete this location?')) {
        return;
    }
    
    try {
        const { error } = await supabaseClient
            .from('locations')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
        
        alert('Location deleted successfully');
        loadLocations();
    } catch (error) {
        console.error('Error deleting location:', error);
        alert('Failed to delete location');
    }
}

function filterLocations(status) {
    currentFilter = status;
    filterAndRenderLocations();
}

function searchLocations(search) {
    currentSearch = search;
    filterAndRenderLocations();
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', () => {
    initMap();
    
    document.getElementById('addLocationBtn').addEventListener('click', () => openModal());
    document.getElementById('cancelBtn').addEventListener('click', closeModal);
    document.querySelector('.close').addEventListener('click', closeModal);
    document.getElementById('locationForm').addEventListener('submit', saveLocation);
    document.getElementById('statusFilter').addEventListener('change', (e) => filterLocations(e.target.value));
    document.getElementById('searchInput').addEventListener('input', (e) => searchLocations(e.target.value));
    
    window.addEventListener('click', (e) => {
        if (e.target === document.getElementById('locationModal')) {
            closeModal();
        }
    });
});
