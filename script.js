// Configuration
const SHEET_ID = '1VpNH_22-Bjuijgcah7iN9TcHyqYJ_aMe3DvoWJQCW4c';
const API_KEY = 'AIzaSyDummy'; // Not needed for public sheets
const SHEET_NAME = 'Sheet1';

// Global variables
let allOrganizations = [];
let filteredOrganizations = [];
let syriaHierarchy = {};
let currentView = 'grid';

// DOM Elements
const organizationsContainer = document.getElementById('organizations-container');
const searchInput = document.getElementById('search-input');
const governorateFilter = document.getElementById('governorate-filter');
const districtFilter = document.getElementById('district-filter');
const subdistrictFilter = document.getElementById('subdistrict-filter');
const serviceFilter = document.getElementById('service-filter');
const clearFiltersBtn = document.getElementById('clear-filters');
const resultsCount = document.getElementById('results-count');
const noResults = document.getElementById('no-results');
const gridViewBtn = document.getElementById('grid-view');
const listViewBtn = document.getElementById('list-view');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    initializeVisitorCounter();
});

// Visitor Counter Functions
function initializeVisitorCounter() {
    updateVisitorCount();
    animateCounter();
}

function updateVisitorCount() {
    // Get current visitor count from localStorage
    let visitorCount = localStorage.getItem('visitorCount');
    
    if (!visitorCount) {
        // If no count exists, start from a random number between 1000-5000 for realism
        visitorCount = Math.floor(Math.random() * 4000) + 1000;
    } else {
        visitorCount = parseInt(visitorCount);
    }
    
    // Check if this is a new visit (using sessionStorage)
    if (!sessionStorage.getItem('hasVisited')) {
        visitorCount++;
        sessionStorage.setItem('hasVisited', 'true');
    }
    
    // Save updated count
    localStorage.setItem('visitorCount', visitorCount);
    
    // Display the count
    document.getElementById('visitor-count').textContent = formatNumber(visitorCount);
}

function formatNumber(num) {
    // Format number with Arabic numerals and thousands separator
    return num.toLocaleString('ar-EG');
}

function animateCounter() {
    const counterElement = document.getElementById('visitor-count');
    const finalCount = parseInt(localStorage.getItem('visitorCount'));
    const startCount = Math.max(0, finalCount - 50);
    const duration = 2000; // 2 seconds
    const steps = 60;
    const increment = (finalCount - startCount) / steps;
    const stepDuration = duration / steps;
    
    let currentCount = startCount;
    
    const timer = setInterval(() => {
        currentCount += increment;
        if (currentCount >= finalCount) {
            currentCount = finalCount;
            clearInterval(timer);
        }
        counterElement.textContent = formatNumber(Math.floor(currentCount));
    }, stepDuration);
}

async function initializeApp() {
    try {
        // Load Syria hierarchy data
        await loadSyriaHierarchy();
        
        // Load organizations data
        await loadOrganizationsData();
        
        // Setup event listeners
        setupEventListeners();
        
        // Initialize filters
        populateFilters();
        
        // Display all organizations initially
        displayOrganizations(allOrganizations);
        
    } catch (error) {
        console.error('Error initializing app:', error);
        showError('حدث خطأ في تحميل البيانات. يرجى المحاولة مرة أخرى.');
    }
}

async function loadSyriaHierarchy() {
    try {
        const response = await fetch('./syria_hierarchy.json');
        if (!response.ok) {
            throw new Error('Failed to load Syria hierarchy data');
        }
        syriaHierarchy = await response.json();
        console.log('Syria hierarchy loaded:', Object.keys(syriaHierarchy).length, 'governorates');
    } catch (error) {
        console.error('Error loading Syria hierarchy:', error);
        // Continue without hierarchy data
        syriaHierarchy = {};
    }
}

async function loadOrganizationsData() {
    try {
        const csvUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=0`;
        const response = await fetch(csvUrl);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const csvText = await response.text();
        allOrganizations = parseCSV(csvText);
        filteredOrganizations = [...allOrganizations];
        
        console.log('Organizations loaded:', allOrganizations.length);
    } catch (error) {
        console.error('Error loading organizations data:', error);
        throw error;
    }
}

function parseCSV(csvText) {
    const lines = csvText.split(/\r?\n/);
    if (lines.length < 2) return [];
    
    const headers = lines[0].split(",").map(header => header.trim().replace(/"/g, "));
    const organizations = [];
    
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const values = parseCSVLine(line);
        if (values.length === headers.length) { // Ensure number of values matches headers
            const org = {};
            headers.forEach((header, index) => {
                org[header] = values[index] ? values[index].trim().replace(/"/g, ") : ";
            });
            
            // Only add if organization name exists
            if (org["اسم المنظمة"]) { // Use specific header for check
                organizations.push(org);
            }
        }
    }
    
    return organizations;
}

function parseCSVLine(line) {
    const values = [];
    let inQuote = false;
    let currentField = "";
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === "\"") {
            inQuote = !inQuote;
        } else if (char === "," && !inQuote) {
            values.push(currentField);
            currentField = "";
        } else {
            currentField += char;
        }
    }
    values.push(currentField); // Add the last field
    return values;
}

function setupEventListeners() {
    // Search input
    searchInput.addEventListener('input', debounce(applyFilters, 300));
    
    // Filter dropdowns
    governorateFilter.addEventListener('change', onGovernorateChange);
    districtFilter.addEventListener('change', onDistrictChange);
    subdistrictFilter.addEventListener('change', applyFilters);
    serviceFilter.addEventListener('change', applyFilters);
    
    // Clear filters button
    clearFiltersBtn.addEventListener('click', clearAllFilters);
    
    // View toggle buttons
    gridViewBtn.addEventListener('click', () => setView('grid'));
    listViewBtn.addEventListener('click', () => setView('list'));
}

function populateFilters() {
    // Populate governorates
    populateGovernoratesFilter();
    
    // Populate services from organizations data
    populateServicesFilter();
}

function populateGovernoratesFilter() {
    // Clear existing options except the first one
    governorateFilter.innerHTML = '<option value="">جميع المحافظات</option>';
    
    // Add governorates from Syria hierarchy
    Object.values(syriaHierarchy).forEach(governorate => {
        const option = document.createElement('option');
        option.value = governorate.code;
        option.textContent = governorate.name_ar;
        governorateFilter.appendChild(option);
    });
}

function populateServicesFilter() {
    const services = new Set();
    
    allOrganizations.forEach(org => {
        const serviceType = org["نوع الخدمة"]; 
        if (serviceType) {
            services.add(serviceType);
        }
    });
    
    // Clear existing options except the first one
    serviceFilter.innerHTML = 
    '<option value="">جميع الخدمات</option>';
    
    // Add unique services
    Array.from(services).sort().forEach(service => {
        const option = document.createElement("option");
        option.value = service;
        option.textContent = service;
        serviceFilter.appendChild(option);
    });
}

function onGovernorateChange() {
    const selectedGov = governorateFilter.value;
    
    // Reset and disable district filter
    districtFilter.innerHTML = '<option value="">اختر المحافظة أولاً</option>';
    districtFilter.disabled = true;
    
    // Reset and disable subdistrict filter
    subdistrictFilter.innerHTML = '<option value="">اختر الناحية أولاً</option>';
    subdistrictFilter.disabled = true;
    
    if (selectedGov && syriaHierarchy[selectedGov]) {
        // Populate districts for selected governorate
        districtFilter.innerHTML = '<option value="">جميع النواحي</option>';
        
        Object.values(syriaHierarchy[selectedGov].districts).forEach(district => {
            const option = document.createElement('option');
            option.value = district.code;
            option.textContent = district.name_ar;
            districtFilter.appendChild(option);
        });
        
        districtFilter.disabled = false;
    }
    
    applyFilters();
}

function onDistrictChange() {
    const selectedGov = governorateFilter.value;
    const selectedDistrict = districtFilter.value;
    
    // Reset and disable subdistrict filter
    subdistrictFilter.innerHTML = '<option value="">اختر الناحية أولاً</option>';
    subdistrictFilter.disabled = true;
    
    if (selectedGov && selectedDistrict && syriaHierarchy[selectedGov] && syriaHierarchy[selectedGov].districts[selectedDistrict]) {
        // Populate subdistricts for selected district
        subdistrictFilter.innerHTML = '<option value="">جميع المناطق</option>';
        
        Object.values(syriaHierarchy[selectedGov].districts[selectedDistrict].subdistricts).forEach(subdistrict => {
            const option = document.createElement('option');
            option.value = subdistrict.code;
            option.textContent = subdistrict.name_ar;
            subdistrictFilter.appendChild(option);
        });
        
        subdistrictFilter.disabled = false;
    }
    
    applyFilters();
}

function applyFilters() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedGovCode = governorateFilter.value;
    const selectedDistrictCode = districtFilter.value;
    const selectedSubdistrictCode = subdistrictFilter.value;
    const selectedService = serviceFilter.value;

    filteredOrganizations = allOrganizations.filter(org => {
        const orgName = org["اسم المنظمة"] || "";
        const serviceType = org["نوع الخدمة"] || "";
        const orgGovernorateName = org["المحافظة"] || "";
        const orgDistrictName = org["المنطقة"] || ""; // This is the 'المنطقة' column from the sheet, which contains district/subdistrict names

        // 1. Search term filter
        if (searchTerm && !orgName.toLowerCase().includes(searchTerm) && !serviceType.toLowerCase().includes(searchTerm)) {
            return false;
        }

        // 2. Service filter
        if (selectedService && serviceType !== selectedService) {
            return false;
        }

        // 3. Location filters (Governorate -> District -> Subdistrict)
        let matchesLocation = true;

        if (selectedGovCode) {
            const govData = syriaHierarchy[selectedGovCode];
            if (!govData || orgGovernorateName !== govData.name_ar) {
                matchesLocation = false;
            }

            if (matchesLocation && selectedDistrictCode) {
                const districtData = govData.districts[selectedDistrictCode];
                // Check if the organization's 'المنطقة' matches the selected district name
                if (!districtData || orgDistrictName !== districtData.name_ar) {
                    matchesLocation = false;
                }

                if (matchesLocation && selectedSubdistrictCode) {
                    const subdistrictData = districtData.subdistricts[selectedSubdistrictCode];
                    // Check if the organization's 'المنطقة' matches the selected subdistrict name
                    if (!subdistrictData || orgDistrictName !== subdistrictData.name_ar) {
                        matchesLocation = false;
                    }
                }
            }
        }

        return matchesLocation;
    });

    displayOrganizations(filteredOrganizations);
}

function clearAllFilters() {
    searchInput.value = '';
    governorateFilter.value = '';
    districtFilter.innerHTML = '<option value="">اختر المحافظة أولاً</option>';
    districtFilter.disabled = true;
    subdistrictFilter.innerHTML = '<option value="">اختر الناحية أولاً</option>';
    subdistrictFilter.disabled = true;
    serviceFilter.value = '';
    
    filteredOrganizations = [...allOrganizations];
    displayOrganizations(filteredOrganizations);
}

function displayOrganizations(organizations) {
    // Update results count
    resultsCount.textContent = `تم العثور على ${organizations.length} منظمة`;
    
    // Clear container
    organizationsContainer.innerHTML = "";
    
    if (organizations.length === 0) {
        noResults.style.display = "block";
        return;
    }
    
    noResults.style.display = "none";
    
    // Use a DocumentFragment to improve rendering performance
    const fragment = document.createDocumentFragment();
    organizations.forEach(org => {
        const orgCard = createOrganizationCard(org);
        fragment.appendChild(orgCard);
    });
    organizationsContainer.appendChild(fragment);
}

function createOrganizationCard(org) {
    const card = document.createElement("div");
    card.className = `organization-card ${currentView}-view`;
    
    const orgName = org["اسم المنظمة"] || "غير محدد";
    const serviceType = org["نوع الخدمة"] || "غير محدد";
    const governorate = org["المحافظة"] || "غير محدد";
    const region = org["المنطقة"] || "غير محدد";
    const address = org["عنوان اقرب مكتب"] || "غير محدد";
    const phone = org["رقم تواصل"] || "";
    const email = org["الايميل"] || "";
    const serviceDetails = org["تفاصيل الخدمة"] || "غير محدد";
    const registrationInfo = org["كيفية التسجيل فيها"] || "غير محدد";
    
    card.innerHTML = `
        <div class="organization-header">
            <h3 class="organization-name">${orgName}</h3>
            <span class="service-type">${serviceType}</span>
        </div>
        
        <div class="organization-details">
            <div class="detail-item">
                <i class="fas fa-map-marker-alt"></i>
                <span><strong>الموقع:</strong> ${governorate} - ${region}</span>
            </div>
            
            <div class="detail-item">
                <i class="fas fa-building"></i>
                <span><strong>العنوان:</strong> ${address}</span>
            </div>
            
            <div class="detail-item">
                <i class="fas fa-info-circle"></i>
                <span><strong>تفاصيل الخدمة:</strong> ${serviceDetails}</span>
            </div>
            
            <div class="detail-item">
                <i class="fas fa-clipboard-list"></i>
                <span><strong>كيفية التسجيل:</strong> ${registrationInfo}</span>
            </div>
        </div>
        
        <div class="organization-actions">
            ${phone ? `<a href="tel:${phone}" class="action-btn call-btn"><i class="fas fa-phone"></i> اتصال</a>` : ""}
            ${email ? `<a href="mailto:${email}" class="action-btn email-btn"><i class="fas fa-envelope"></i> إيميل</a>` : ""}
        </div>
    `;
    
    return card;
}

function setView(view) {
    currentView = view;
    
    // Update button states
    gridViewBtn.classList.toggle('active', view === 'grid');
    listViewBtn.classList.toggle('active', view === 'list');
    
    // Update container class
    organizationsContainer.className = `organizations-${view}`;
    
    // Re-render organizations with new view
    displayOrganizations(filteredOrganizations);
}

function showError(message) {
    organizationsContainer.innerHTML = `
        <div class="error-message">
            <i class="fas fa-exclamation-triangle"></i>
            <p>${message}</p>
        </div>
    `;
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

