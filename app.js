// Application State Management
let donors = [];
let requests = [];

// Compatibility rules lookup: recipient blood type -> array of compatible donor blood types
const COMPATIBILITY_RULES = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-']
};

// Initial Mock Data
const MOCK_DONORS = [
  { id: 1, name: "Alexander Wright", bloodGroup: "O-", phone: "9840123456", location: "Adyar, Chennai", dob: "1994-06-12", lastDonation: "2026-03-10" },
  { id: 2, name: "Priya Sharma", bloodGroup: "A+", phone: "9962567890", location: "Velachery, Chennai", dob: "1998-11-22", lastDonation: "" },
  { id: 3, name: "Marcus Aurelius", bloodGroup: "O+", phone: "9884123987", location: "T. Nagar, Chennai", dob: "1989-02-14", lastDonation: "2026-01-20" },
  { id: 4, name: "Sneha Patel", bloodGroup: "AB-", phone: "9790876543", location: "Nungambakkam, Chennai", dob: "2001-08-05", lastDonation: "2025-12-15" },
  { id: 5, name: "David Miller", bloodGroup: "B+", phone: "9841122334", location: "Mylapore, Chennai", dob: "1995-04-30", lastDonation: "2026-04-01" },
  { id: 6, name: "Rohan Varma", bloodGroup: "O-", phone: "9840556677", location: "Anna Nagar, Chennai", dob: "1992-09-18", lastDonation: "" },
  { id: 7, name: "Amina Yusuf", bloodGroup: "A-", phone: "9789334455", location: "Besant Nagar, Chennai", dob: "1997-07-25", lastDonation: "2026-02-28" },
  { id: 8, name: "Vikram Sen", bloodGroup: "B-", phone: "9940112233", location: "Guindy, Chennai", dob: "1988-03-09", lastDonation: "" }
];

const MOCK_REQUESTS = [
  {
    id: 101,
    patientName: "Meera Krishnan",
    bloodGroup: "O+",
    hospital: "Apollo Specialty Hospital, OMR",
    units: 3,
    urgency: "Immediate",
    phone: "9840998877",
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString() // 45 mins ago
  },
  {
    id: 102,
    patientName: "Dr. K. Raghavan",
    bloodGroup: "B-",
    hospital: "Fortis Malar Hospital, Adyar",
    units: 2,
    urgency: "Within 24 hours",
    phone: "9791223344",
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString() // 3 hours ago
  },
  {
    id: 103,
    patientName: "Baby of Anita",
    bloodGroup: "AB-",
    hospital: "MGM Healthcare, Aminjikarai",
    units: 1,
    urgency: "Immediate",
    phone: "9884556611",
    createdAt: new Date(Date.now() - 1000 * 60 * 600).toISOString() // 10 hours ago
  }
];

// Initialize Application
window.addEventListener('DOMContentLoaded', () => {
  // Load data from LocalStorage or seed defaults
  const savedDonors = localStorage.getItem('lifeFlow_donors');
  const savedRequests = localStorage.getItem('lifeFlow_requests');

  if (savedDonors) {
    donors = JSON.parse(savedDonors);
  } else {
    donors = [...MOCK_DONORS];
    localStorage.setItem('lifeFlow_donors', JSON.stringify(donors));
  }

  if (savedRequests) {
    requests = JSON.parse(savedRequests);
  } else {
    requests = [...MOCK_REQUESTS];
    localStorage.setItem('lifeFlow_requests', JSON.stringify(requests));
  }

  // Set default dates to avoid user errors (e.g. max date = today)
  const todayStr = new Date().toISOString().split('T')[0];
  const dobInput = document.getElementById('donor-dob');
  const lastDateInput = document.getElementById('donor-last-date');
  if (dobInput) dobInput.max = todayStr;
  if (lastDateInput) lastDateInput.max = todayStr;

  // Setup visual stats & render content
  updateStats();
  renderRequestsFeed(requests);
  updateHeroLatestCard();
});

// Toast Notification Helper
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `notification-toast flex items-start space-x-3 p-4 rounded-2xl shadow-xl border text-sm pointer-events-auto bg-white transition-all duration-300`;
  
  let icon = '<i class="fa-solid fa-circle-check text-emerald-500 text-lg"></i>';
  let borderClass = 'border-emerald-100';
  if (type === 'error') {
    icon = '<i class="fa-solid fa-circle-xmark text-brand-600 text-lg"></i>';
    borderClass = 'border-brand-100';
  } else if (type === 'info') {
    icon = '<i class="fa-solid fa-circle-info text-blue-500 text-lg"></i>';
    borderClass = 'border-blue-100';
  }

  toast.classList.add(borderClass);

  toast.innerHTML = `
    <div class="flex-shrink-0 mt-0.5">${icon}</div>
    <div class="flex-1 font-semibold text-slate-800">${message}</div>
    <button class="flex-shrink-0 text-slate-400 hover:text-slate-600 focus:outline-none" onclick="this.parentElement.remove()">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  container.appendChild(toast);

  // Automatically fade out and remove after 4.5 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}

// Switch between Donor & Request forms in portal
function switchPortalTab(tab) {
  const btnDonor = document.getElementById('tab-btn-donor');
  const btnRequest = document.getElementById('tab-btn-request');
  const formDonor = document.getElementById('portal-donor-form');
  const formRequest = document.getElementById('portal-request-form');

  if (tab === 'donor') {
    btnDonor.className = "px-6 py-2.5 rounded-xl text-sm font-bold transition-all text-brand-800 bg-white shadow-sm";
    btnRequest.className = "px-6 py-2.5 rounded-xl text-sm font-bold transition-all text-slate-600 hover:text-slate-800";
    formDonor.classList.remove('hidden');
    formRequest.classList.add('hidden');
  } else {
    btnRequest.className = "px-6 py-2.5 rounded-xl text-sm font-bold transition-all text-brand-800 bg-white shadow-sm";
    btnDonor.className = "px-6 py-2.5 rounded-xl text-sm font-bold transition-all text-slate-600 hover:text-slate-800";
    formDonor.classList.add('hidden');
    formRequest.classList.remove('hidden');
  }
}

// Age Validation Helper: check if age is >= 18
function calculateAge(dobString) {
  const today = new Date();
  const birthDate = new Date(dobString);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

// Handle Donor Registration
function handleDonorRegistration(event) {
  event.preventDefault();

  const name = document.getElementById('donor-name').value.trim();
  const bloodGroup = document.getElementById('donor-blood').value;
  const phone = document.getElementById('donor-phone').value.trim();
  const location = document.getElementById('donor-location').value.trim();
  const dob = document.getElementById('donor-dob').value;
  const lastDonation = document.getElementById('donor-last-date').value;

  // Age restriction check
  const age = calculateAge(dob);
  if (age < 18) {
    showToast("Registration Failed: You must be at least 18 years old to donate blood.", "error");
    return;
  }

  // Create new donor object
  const newDonor = {
    id: Date.now(),
    name,
    bloodGroup,
    phone,
    location,
    dob,
    lastDonation: lastDonation || ""
  };

  // Update state and save
  donors.unshift(newDonor);
  localStorage.setItem('lifeFlow_donors', JSON.stringify(donors));

  // Reset form
  document.getElementById('donor-form').reset();

  // Update metrics
  updateStats();
  showToast(`Thank you ${name}! You have been registered as an active ${bloodGroup} donor.`);
}

// Handle Urgent Blood Request Submission
function handleRequestSubmission(event) {
  event.preventDefault();

  const patientName = document.getElementById('patient-name').value.trim();
  const bloodGroup = document.getElementById('patient-blood').value;
  const hospital = document.getElementById('patient-hospital').value.trim();
  const units = parseInt(document.getElementById('patient-units').value);
  const urgency = document.getElementById('patient-urgency').value;
  const phone = document.getElementById('patient-phone').value.trim();

  // Create request object
  const newRequest = {
    id: Date.now(),
    patientName,
    bloodGroup,
    hospital,
    units,
    urgency,
    phone,
    createdAt: new Date().toISOString()
  };

  // Update state and save
  requests.unshift(newRequest);
  localStorage.setItem('lifeFlow_requests', JSON.stringify(requests));

  // Reset form
  document.getElementById('request-form').reset();

  // Update DOM & Hero card
  updateStats();
  renderRequestsFeed(requests);
  updateHeroLatestCard();

  showToast(`Urgent request for ${patientName} (${bloodGroup}) broadcasted successfully.`);
  
  // Smooth scroll to feed
  document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
}

// Update Header Hero Latest Card
function updateHeroLatestCard() {
  if (requests.length === 0) return;
  const latest = requests[0];
  const locEl = document.getElementById('hero-latest-location');
  const bloodEl = document.getElementById('hero-latest-blood');
  if (locEl) locEl.textContent = latest.hospital;
  if (bloodEl) bloodEl.textContent = `${latest.bloodGroup} ${latest.bloodGroup.includes('+') || latest.bloodGroup.includes('-') ? '' : 'Group'}`;
}

// Update Statistics counters on page
function updateStats() {
  const activeDonorsCount = donors.length;
  const activeRequestsCount = requests.length;
  // Dynamic calculation for lives saved (arbitrary multiplier for mock visualization + donor activity)
  const baseLivesSaved = 450;
  const totalLivesSaved = baseLivesSaved + (activeDonorsCount * 2) - activeRequestsCount;

  animateCounter('stat-donors', activeDonorsCount);
  animateCounter('stat-requests', activeRequestsCount);
  animateCounter('stat-lives', totalLivesSaved);
}

// Simple counter animation
function animateCounter(id, targetVal) {
  const el = document.getElementById(id);
  if (!el) return;

  const currentVal = parseInt(el.textContent.replace(/,/g, '')) || 0;
  if (currentVal === targetVal) return;

  const duration = 800; // ms
  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    // easeOutQuad curve
    const easeProgress = progress * (2 - progress);
    const val = Math.floor(currentVal + (targetVal - currentVal) * easeProgress);
    
    el.textContent = val.toLocaleString();

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = targetVal.toLocaleString();
    }
  }

  requestAnimationFrame(step);
}

// Render Urgent Blood Requests Feed Cards
function renderRequestsFeed(data) {
  const container = document.getElementById('requests-feed');
  const emptyState = document.getElementById('empty-state');
  if (!container) return;

  container.innerHTML = '';

  if (data.length === 0) {
    container.classList.add('hidden');
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }

  container.classList.remove('hidden');
  if (emptyState) emptyState.classList.add('hidden');

  data.forEach(req => {
    const card = document.createElement('div');
    card.className = "bg-white rounded-3xl p-6 border border-slate-100 shadow-md hover:shadow-xl transition-all duration-300 relative flex flex-col justify-between group hover:-translate-y-1";
    
    // Header row
    let urgencyBadgeColor = "bg-amber-50 text-amber-800 border-amber-100";
    let isUrgentPulse = "";
    if (req.urgency.toLowerCase().includes('immediate')) {
      urgencyBadgeColor = "bg-brand-50 text-brand-800 border-brand-100 font-bold";
      isUrgentPulse = `<span class="absolute top-4 right-4 flex h-3 w-3">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
        <span class="relative inline-flex rounded-full h-3 w-3 bg-brand-600"></span>
      </span>`;
    }

    const timeAgo = formatTimeAgo(new Date(req.createdAt));

    card.innerHTML = `
      ${isUrgentPulse}
      <div>
        <div class="flex items-center justify-between mb-4">
          <span class="w-12 h-12 rounded-full bg-brand-50 flex items-center justify-center font-extrabold text-brand-700 text-lg border border-brand-100">
            ${req.bloodGroup}
          </span>
          <span class="px-2.5 py-1 text-xs font-semibold rounded-lg border ${urgencyBadgeColor}">
            ${req.urgency}
          </span>
        </div>

        <div class="space-y-2">
          <h4 class="font-bold text-slate-900 group-hover:text-brand-600 transition-colors">${req.patientName}</h4>
          <p class="text-xs text-slate-500 font-medium leading-relaxed">
            <i class="fa-solid fa-hospital text-brand-500 mr-1.5"></i> ${req.hospital}
          </p>
          <div class="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span><i class="fa-solid fa-cubes text-slate-400 mr-1"></i> Needed: <strong>${req.units} Unit${req.units > 1 ? 's' : ''}</strong></span>
            <span><i class="fa-solid fa-clock text-slate-400 mr-1"></i> ${timeAgo}</span>
          </div>
        </div>
      </div>

      <div class="mt-5 pt-3">
        <button onclick="openMatchingModal(${req.id})" class="w-full inline-flex items-center justify-center py-2.5 bg-slate-900 group-hover:bg-brand-600 text-white rounded-xl text-xs font-bold transition-all hover:shadow-md active:scale-95">
          <i class="fa-solid fa-share-nodes mr-1.5"></i> View Matches & Contact
        </button>
      </div>
    `;

    container.appendChild(card);
  });
}

// Format relative times
function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Filter Feed requests
function filterRequests() {
  const bloodVal = document.getElementById('filter-blood-group').value;
  const searchVal = document.getElementById('filter-location').value.toLowerCase().trim();

  let filtered = requests;

  if (bloodVal) {
    filtered = filtered.filter(r => r.bloodGroup === bloodVal);
  }

  if (searchVal) {
    filtered = filtered.filter(r => 
      r.hospital.toLowerCase().includes(searchVal) || 
      r.patientName.toLowerCase().includes(searchVal)
    );
  }

  renderRequestsFeed(filtered);
}

// Reset filter UI
function resetFilters() {
  document.getElementById('filter-blood-group').value = '';
  document.getElementById('filter-location').value = '';
  renderRequestsFeed(requests);
}

// Active Match View Session Info
let currentActiveRequestForMatches = null;

// Modal Match View Action
function openMatchingModal(requestId) {
  const req = requests.find(r => r.id === requestId);
  if (!req) return;

  currentActiveRequestForMatches = req;

  // Set patient values
  document.getElementById('modal-blood-badge').textContent = req.bloodGroup;
  document.getElementById('modal-patient-name').textContent = req.patientName;
  document.getElementById('modal-hospital-name').textContent = req.hospital;
  document.getElementById('modal-units-needed').textContent = `${req.units} Unit${req.units > 1 ? 's' : ''}`;
  document.getElementById('modal-urgency-badge').innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-1 text-amber-600"></i> ${req.urgency}`;
  
  const phoneLink = document.getElementById('modal-patient-phone');
  phoneLink.textContent = req.phone;
  phoneLink.href = `tel:${req.phone}`;

  // Compatibility Rule explanation
  document.getElementById('modal-compat-recipient').textContent = req.bloodGroup;
  const compatDonors = COMPATIBILITY_RULES[req.bloodGroup] || [];
  document.getElementById('modal-compat-donors-list').textContent = compatDonors.join(', ');

  // Compute and show matches
  renderMatchingDonorsList(req.bloodGroup);

  // Show Modal structure with clean transitions
  const modal = document.getElementById('matching-modal');
  modal.classList.remove('hidden');
  // Delay slightly to trigger transition
  setTimeout(() => {
    modal.classList.remove('opacity-0');
    const content = modal.querySelector('.modal-content');
    content.classList.remove('scale-95', 'opacity-0');
  }, 10);
}

function closeMatchingModal() {
  const modal = document.getElementById('matching-modal');
  const content = modal.querySelector('.modal-content');
  
  content.classList.add('scale-95', 'opacity-0');
  setTimeout(() => {
    modal.classList.add('hidden');
    currentActiveRequestForMatches = null;
  }, 300);
}

// Build Compatible matches layout list
function renderMatchingDonorsList(recipientBloodGroup) {
  const container = document.getElementById('modal-matches-list');
  const countEl = document.getElementById('matches-count');
  if (!container) return;

  container.innerHTML = '';

  const compatTypes = COMPATIBILITY_RULES[recipientBloodGroup] || [];
  
  // Filter registered donors by compatible blood groups
  const matches = donors.filter(d => compatTypes.includes(d.bloodGroup));
  countEl.textContent = matches.length;

  if (matches.length === 0) {
    container.innerHTML = `
      <div class="text-center py-6 border border-slate-100 rounded-2xl bg-slate-50">
        <i class="fa-solid fa-face-frown text-slate-400 text-xl mb-1.5"></i>
        <p class="text-slate-700 text-xs font-semibold">No direct compatible donors in Chennai yet</p>
        <p class="text-slate-500 text-[10px] mt-0.5">Be the first to register as an eligible donor in the Action Portal.</p>
      </div>
    `;
    return;
  }

  matches.forEach(donor => {
    const item = document.createElement('div');
    item.className = "flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100 hover:border-brand-200 transition-colors";
    
    const lastDonationLabel = donor.lastDonation 
      ? `Last donated: ${new Date(donor.lastDonation).toLocaleDateString(undefined, {month: 'short', year: 'numeric'})}`
      : "Never donated (Ready)";

    item.innerHTML = `
      <div class="flex items-center space-x-3">
        <span class="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-800 text-xs">
          ${donor.bloodGroup}
        </span>
        <div>
          <h5 class="text-xs font-bold text-slate-900">${donor.name}</h5>
          <p class="text-[10px] text-slate-500 flex items-center mt-0.5">
            <i class="fa-solid fa-location-dot mr-1"></i> ${donor.location}
            <span class="mx-1.5 text-slate-300">&middot;</span>
            <i class="fa-solid fa-calendar-day mr-1"></i> ${lastDonationLabel}
          </p>
        </div>
      </div>

      <div class="flex items-center space-x-2">
        <a href="tel:${donor.phone}" onclick="handleCallMock('${donor.name}')" class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 flex items-center justify-center text-xs transition-colors" title="Call Donor">
          <i class="fa-solid fa-phone"></i>
        </a>
        <button onclick="handleSMSAlertMock('${donor.name}', '${donor.phone}')" class="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 hover:bg-brand-100 hover:text-brand-700 flex items-center justify-center text-xs transition-colors" title="SMS Alert">
          <i class="fa-solid fa-envelope"></i>
        </button>
      </div>
    `;

    container.appendChild(item);
  });
}

// Call action mock
function handleCallMock(donorName) {
  showToast(`Initiating call simulation to donor ${donorName}...`, 'info');
}

// SMS action mock
function handleSMSAlertMock(donorName, donorPhone) {
  if (!currentActiveRequestForMatches) return;
  const p = currentActiveRequestForMatches;
  const msg = `Urgent alert sent to ${donorName} (${donorPhone}): Patient ${p.patientName} urgently requires ${p.bloodGroup} blood at ${p.hospital}.`;
  
  showToast(`SMS Broadcast simulation: ${msg}`, 'info');
}

// Broadcast alerts to all matches
function simulateBroadcastAlert() {
  if (!currentActiveRequestForMatches) return;
  const compatTypes = COMPATIBILITY_RULES[currentActiveRequestForMatches.bloodGroup] || [];
  const matches = donors.filter(d => compatTypes.includes(d.bloodGroup));

  if (matches.length === 0) {
    showToast("No matching donors available to broadcast to.", "error");
    return;
  }

  showToast(`Dispatched emergency SMS alerts to ${matches.length} matching donor(s) immediately.`, 'success');
  closeMatchingModal();
}
