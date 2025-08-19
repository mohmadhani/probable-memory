const SHEET_ID = '1VpNH_22-Bjuijgcah7iN9TcHyqYJ_aMe3DvoWJQCW4c';

let allOrganizations = [];
let filteredOrganizations = [];
let currentView = 'grid';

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

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    initializeVisitorCounter();
});

function initializeVisitorCounter() {
    updateVisitorCount();
    animateCounter();
}

function updateVisitorCount() {
    let visitorCount = localStorage.getItem('visitorCount');
    
    if (!visitorCount) {
        visitorCount = Math.floor(Math.random() * 4000) + 1000;
    } else {
        visitorCount = parseInt(visitorCount);
    }
    
    if (!sessionStorage.getItem('hasVisited')) {
        visitorCount++;
        sessionStorage.setItem('hasVisited', 'true');
    }
    
    localStorage.setItem('visitorCount', visitorCount);
    document.getElementById('visitor-count').textContent = formatNumber(visitorCount);
}

function formatNumber(num) {
    return num.toLocaleString('ar-EG');
}

function animateCounter() {
    const counterElement = document.getElementById('visitor-count');
    const finalCount = parseInt(localStorage.getItem('visitorCount'));
    const startCount = Math.max(0, finalCount - 50);
    const duration = 2000; 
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
    console.log('Starting app initialization...');
    try {
        await loadOrganizationsData();
        setupEventListeners();
        populateFilters();
        displayOrganizations(allOrganizations);
        console.log('App initialization completed successfully!');
    } catch (error) {
        console.error('Error initializing app:', error);
        showError('حدث خطأ في تحميل البيانات. يرجى المحاولة مرة أخرى.');
    }
}

async function loadOrganizationsData() {
    try {
        const csvUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=0`;
        console.log("Fetching CSV from:", csvUrl);
        const response = await fetch(csvUrl);
        
        if (!response.ok) {
            console.error(`HTTP error! status: ${response.status}`);
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const csvText = await response.text();
        console.log("CSV text received (first 500 chars):\n", csvText.substring(0, 500));
        allOrganizations = parseCSV(csvText);
        filteredOrganizations = [...allOrganizations];
        
        console.log("Organizations loaded:", allOrganizations.length);
    } catch (error) {
        console.error("Error loading organizations data:", error);
        throw error;
    }
}

function parseCSV(csvText) {
    const lines = csvText.split(/\r?\n/);
    console.log("CSV lines count:", lines.length);
    if (lines.length < 2) {
        console.warn("CSV text has less than 2 lines.");
        return [];
    }
    
    const headers = lines[0].split(',').map(header => header.trim().replace(/"/g, ''));
    console.log("CSV Headers:", headers);
    const organizations = [];
    
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const values = parseCSVLine(line);
        if (values.length === headers.length) {
            const org = {};
            headers.forEach((header, index) => {
                org[header] = values[index] ? values[index].trim().replace(/"/g, '') : '';
            });
            
            if (org["اسم المنظمة"]) {
                organizations.push(org);
            }
        } else {
            console.warn(`Skipping line ${i} due to header/value mismatch. Headers: ${headers.length}, Values: ${values.length}. Line: ${line}`);
        }
    }
    
    console.log("Parsed organizations count:", organizations.length);
    return organizations;
}

function parseCSVLine(line) {
    const values = [];
    let inQuote = false;
    let currentField = "";
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuote = !inQuote;
        } else if (char === ',' && !inQuote) {
            values.push(currentField);
            currentField = "";
        } else {
            currentField += char;
        }
    }
    values.push(currentField); 
    return values;
}

function setupEventListeners() {
    searchInput.addEventListener('input', debounce(applyFilters, 300));
    governorateFilter.addEventListener('change', applyFilters);
    districtFilter.addEventListener('change', applyFilters);
    subdistrictFilter.addEventListener('change', applyFilters);
    serviceFilter.addEventListener('change', applyFilters);
    clearFiltersBtn.addEventListener('click', clearAllFilters);
    gridViewBtn.addEventListener('click', () => setView('grid'));
    listViewBtn.addEventListener('click', () => setView('list'));
}

function populateFilters() {
    populateGovernoratesFilter();
    populateDistrictsFilter();
    populateSubdistrictsFilter();
    populateServicesFilter();
}

function populateGovernoratesFilter() {
    const governorates = new Set();
    allOrganizations.forEach(org => {
        const gov = org["المحافظة"];
        if (gov) governorates.add(gov);
    });
    
    governorateFilter.innerHTML = '<option value="">جميع المحافظات</option>';
    Array.from(governorates).sort().forEach(gov => {
        const option = document.createElement('option');
        option.value = gov;
        option.textContent = gov;
        governorateFilter.appendChild(option);
    });
}

function populateDistrictsFilter() {
    const districts = new Set();
    allOrganizations.forEach(org => {
        const district = org["المنطقة"];
        if (district) districts.add(district);
    });
    
    districtFilter.innerHTML = '<option value="">جميع النواحي</option>';
    Array.from(districts).sort().forEach(district => {
        const option = document.createElement('option');
        option.value = district;
        option.textContent = district;
        districtFilter.appendChild(option);
    });
}

function populateSubdistrictsFilter() {
    // For now, we'll use the same as districts since the data structure is simplified
    subdistrictFilter.innerHTML = '<option value="">جميع المناطق</option>';
    subdistrictFilter.disabled = true; // Disable for now since we're simplifying
}

function populateServicesFilter() {
    const services = new Set();
    allOrganizations.forEach(org => {
        const serviceType = org["نوع الخدمة"]; 
        if (serviceType) {
            services.add(serviceType);
        }
    });
    serviceFilter.innerHTML = '<option value="">جميع الخدمات</option>';
    Array.from(services).sort().forEach(service => {
        const option = document.createElement("option");
        option.value = service;
        option.textContent = service;
        serviceFilter.appendChild(option);
    });
}

function applyFilters() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedGov = governorateFilter.value;
    const selectedDistrict = districtFilter.value;
    const selectedService = serviceFilter.value;

    console.log('--- Applying filters ---');
    console.log('Search Term:', searchTerm);
    console.log('Selected Governorate:', selectedGov);
    console.log('Selected District:', selectedDistrict);
    console.log('Selected Service:', selectedService);

    filteredOrganizations = allOrganizations.filter(org => {
        const orgName = org["اسم المنظمة"] || "";
        const serviceType = org["نوع الخدمة"] || "";
        const orgGovernorate = org["المحافظة"] || "";
        const orgDistrict = org["المنطقة"] || ""; 

        // 1. Search term filter
        if (searchTerm && 
            !(orgName.toLowerCase().includes(searchTerm) || 
              serviceType.toLowerCase().includes(searchTerm) ||
              orgGovernorate.toLowerCase().includes(searchTerm) ||
              orgDistrict.toLowerCase().includes(searchTerm))) {
            return false;
        }

        // 2. Service filter
        if (selectedService && serviceType !== selectedService) {
            return false;
        }

        // 3. Governorate filter
        if (selectedGov && orgGovernorate !== selectedGov) {
            return false;
        }

        // 4. District filter
        if (selectedDistrict && orgDistrict !== selectedDistrict) {
            return false;
        }

        return true;
    });

    console.log("Filtered organizations count:", filteredOrganizations.length);
    displayOrganizations(filteredOrganizations);
    
    // Update district filter based on selected governorate
    updateDistrictFilter();
}

function updateDistrictFilter() {
    const selectedGov = governorateFilter.value;
    
    if (!selectedGov) {
        // Show all districts
        populateDistrictsFilter();
        return;
    }
    
    // Show only districts for selected governorate
    const districts = new Set();
    allOrganizations.forEach(org => {
        if (org["المحافظة"] === selectedGov) {
            const district = org["المنطقة"];
            if (district) districts.add(district);
        }
    });
    
    const currentValue = districtFilter.value;
    districtFilter.innerHTML = '<option value="">جميع النواحي</option>';
    Array.from(districts).sort().forEach(district => {
        const option = document.createElement('option');
        option.value = district;
        option.textContent = district;
        if (district === currentValue) option.selected = true;
        districtFilter.appendChild(option);
    });
}

function clearAllFilters() {
    searchInput.value = '';
    governorateFilter.value = '';
    districtFilter.value = '';
    subdistrictFilter.value = '';
    serviceFilter.value = '';
    
    populateDistrictsFilter(); // Reset district filter
    filteredOrganizations = [...allOrganizations];
    displayOrganizations(filteredOrganizations);
}

function displayOrganizations(organizations) {
    resultsCount.textContent = `تم العثور على ${organizations.length} منظمة`;
    organizationsContainer.innerHTML = "";
    
    if (organizations.length === 0) {
        noResults.style.display = "block";
        return;
    }
    
    noResults.style.display = "none";
    
    const fragment = document.createDocumentFragment();
    organizations.forEach(org => {
        const orgCard = createOrganizationCard(org);
        fragment.appendChild(orgCard);
    });
    organizationsContainer.appendChild(fragment);
}

function createOrganizationCard(org) {
    const card = document.createElement('div');
    card.className = 'organization-card';
    
    const phone = org["رقم تواصل"] || "غير محدد";
    const email = org["الايميل"] || "غير محدد";
    const address = org["عنوان أقرب مكتب"] || "غير محدد";
    const details = org["تفاصيل الخدمة"] || "غير متوفرة";
    const registration = org["كيفية التسجيل فيها"] || "غير متوفرة";
    
    card.innerHTML = `
        <h3>${org["اسم المنظمة"]}</h3>
        <p><strong>نوع الخدمة:</strong> ${org["نوع الخدمة"]}</p>
        <p><strong>المحافظة:</strong> ${org["المحافظة"]}</p>
        <p><strong>المنطقة:</strong> ${org["المنطقة"]}</p>
        <p><strong>عنوان أقرب مكتب:</strong> ${address}</p>
        <p><strong>رقم تواصل:</strong> ${phone !== "غير محدد" ? `<a href="tel:${phone}">${phone}</a>` : phone}</p>
        <p><strong>الايميل:</strong> ${email !== "غير محدد" ? `<a href="mailto:${email}">${email}</a>` : email}</p>
        <p><strong>تفاصيل الخدمة:</strong> ${details}</p>
        <p><strong>كيفية التسجيل فيها:</strong> ${registration}</p>
    `;
    return card;
}

function debounce(func, delay) {
    let timeout;
    return function(...args) {
        const context = this;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), delay);
    };
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.style.cssText = 'padding: 20px; background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; border-radius: 5px; margin: 20px 0; text-align: center;';
    errorDiv.textContent = message;
    organizationsContainer.appendChild(errorDiv);
}

function setView(viewType) {
    currentView = viewType;
    if (viewType === 'grid') {
        organizationsContainer.classList.remove('list-view');
        organizationsContainer.classList.add('grid-view');
        gridViewBtn.classList.add('active');
        listViewBtn.classList.remove('active');
    } else {
        organizationsContainer.classList.remove('grid-view');
        organizationsContainer.classList.add('list-view');
        listViewBtn.classList.add('active');
        gridViewBtn.classList.remove('active');
    }
    displayOrganizations(filteredOrganizations);
}

