document.addEventListener('DOMContentLoaded', () => {
    // Set locale to Portuguese
    moment.locale('pt-br');

    // Set default date to today
    const dateInput = document.getElementById('eventDate');
    const timeInput = document.getElementById('eventTime');
    const timezoneSelect = document.getElementById('timezone');

    // Set default date to tomorrow
    const tomorrow = moment().add(1, 'days');
    dateInput.value = tomorrow.format('YYYY-MM-DD');
    timeInput.value = "09:00";

    // Try to guess user timezone within the available options
    const userTimezone = moment.tz.guess();
    if (userTimezone) {
        let optionExists = false;
        // Simple fuzzy match or exact match
        for (let i = 0; i < timezoneSelect.options.length; i++) {
            if (timezoneSelect.options[i].value === userTimezone) {
                timezoneSelect.selectedIndex = i;
                optionExists = true;
                break;
            }
        }
    }

    let countdownInterval;

    let logoDataUrl = null;

    // Handle File Input
    document.getElementById('schoolLogoFile').addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function (evt) {
                logoDataUrl = evt.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    document.getElementById('eventForm').addEventListener('submit', function (e) {
        e.preventDefault();

        const school = document.getElementById('eventSchool').value;
        const title = document.getElementById('eventTitle').value;
        const description = document.getElementById('eventDescription').value;
        const location = document.getElementById('eventLocation').value;
        const date = document.getElementById('eventDate').value;
        const time = document.getElementById('eventTime').value;
        const timezone = document.getElementById('timezone').value;

        // Get selected banner style
        const style = document.querySelector('input[name="bannerStyle"]:checked').value;
        const font = document.getElementById('fontStyle').value;

        // Check for URL logo if file is not present
        let finalLogo = logoDataUrl;
        const urlInput = document.getElementById('schoolLogoUrl').value;
        if (!finalLogo && urlInput) {
            finalLogo = urlInput;
        }

        if (!date || !time) return;

        const eventDateTime = moment.tz(`${date} ${time}`, timezone);
        const googleCalendarUrl = generateGoogleCalendarUrl(school + " - " + title, description, location, eventDateTime, timezone);

        // Prepare Data Object
        const eventData = {
            school,
            title,
            description,
            location,
            eventDateTime,
            timezone,
            googleCalendarUrl,
            style,
            font,
            logo: finalLogo
        };

        // Display in UI
        displayResult(eventData);

        // Populate hidden banner for potential download
        createBanner(eventData);

        // Scroll to result
        setTimeout(() => {
            const resultEl = document.getElementById('result');
            resultEl.scrollIntoView({ behavior: 'smooth' });
            resultEl.classList.add('visible');
        }, 100);
    });

    function generateGoogleCalendarUrl(title, description, location, momentDate, timezone) {
        const start = momentDate.format('YYYYMMDDTHHmmss');
        const end = momentDate.clone().add(1, 'hours').format('YYYYMMDDTHHmmss'); // Default 1 hour duration

        const baseUrl = "https://www.google.com/calendar/render?action=TEMPLATE";
        const params = new URLSearchParams();
        params.append('text', title);
        params.append('details', description);
        params.append('location', location);
        params.append('dates', `${start}/${end}`);
        params.append('ctz', timezone);

        return `${baseUrl}&${params.toString()}`;
    }

    function displayResult(data) {
        const resultContainer = document.getElementById('result');
        const now = moment();

        // Clear previous interval
        if (countdownInterval) clearInterval(countdownInterval);

        // Translation and Formatting
        const shareTitle = `🏫 *${data.school}*\n📅 Convite: *${data.title}*`;
        const shareLoc = `📍 ${data.location || 'Online'}`;
        const shareTime = `🕒 ${data.eventDateTime.format('D [de] MMMM [às] HH:mm')}`;
        const shareLink = `Adicione à agenda: ${data.googleCalendarUrl}`;
        const shareTextBr = encodeURIComponent(`${shareTitle}\n\n${shareLoc}\n${shareTime}\n\n${shareLink}`);
        const shareUrl = encodeURIComponent(data.googleCalendarUrl);

        let html = `
            <div class="result-card">
                <div class="result-header">
                    <div>
                        <div class="school-tag">${data.school}</div>
                        <h2 class="result-title">${data.title}</h2>
                    </div>
                </div>

                <div class="info-grid">
                    <div class="info-item">
                        <i class="fa-regular fa-clock"></i>
                        <div>
                            <strong>${data.eventDateTime.format('D [de] MMMM, YYYY')}</strong><br>
                            <span>${data.eventDateTime.format('HH:mm')} - ${data.timezone}</span>
                        </div>
                    </div>
                    ${data.location ? `
                    <div class="info-item">
                        <i class="fa-solid fa-location-dot"></i>
                        <div>${data.location}</div>
                    </div>` : ''}
                    ${data.description ? `
                    <div class="info-item">
                        <i class="fa-solid fa-align-left"></i>
                        <div>${data.description}</div>
                    </div>` : ''}
                </div>
                
                <div id="countdownDisplay" class="countdown" style="margin-bottom:20px; color:white; font-weight:bold; text-align:center;"></div>

                <div class="action-buttons">
                    <a href="${data.googleCalendarUrl}" target="_blank" class="calendar-btn">
                        <i class="fa-brands fa-google"></i> Adicionar ao Google Agenda
                    </a>
                    
                    <div class="share-grid">
                        <a href="https://wa.me/?text=${shareTextBr}" target="_blank" class="btn-share btn-whatsapp">
                            <i class="fa-brands fa-whatsapp fa-2x"></i> <span>WhatsApp</span>
                        </a>
                        <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" class="btn-share btn-facebook">
                            <i class="fa-brands fa-facebook fa-2x"></i> <span>Facebook</span>
                        </a>
                        <button onclick="downloadBanner()" class="btn-share btn-instagram">
                            <i class="fa-solid fa-download fa-2x"></i> <span>Baixar Convite</span>
                        </button>
                    </div>
                </div>
            </div>
        `;

        resultContainer.innerHTML = html;
        updateCountdown(data.eventDateTime);

        countdownInterval = setInterval(() => {
            updateCountdown(data.eventDateTime);
        }, 1000);
    }

    function createBanner(data) {
        const container = document.getElementById('banner-capture-area');
        const dateStr = data.eventDateTime.format('D [de] MMMM');
        const timeStr = data.eventDateTime.format('HH:mm');

        // Logo Logic
        const getLogoHTML = (styleClass) => {
            if (data.logo) {
                return `<img src="${data.logo}" class="banner-logo ${styleClass}" alt="Logo" crossorigin="anonymous">`;
            } else {
                return `<i class="fa-solid fa-graduation-cap banner-icon ${styleClass}"></i>`;
            }
        };

        let contentHTML = '';

        // Wrap content in font class
        const fontClass = data.font || 'font-outfit';

        if (data.style === 'modern') {
            contentHTML = `
                <div class="banner-base banner-modern ${fontClass}">
                    <div class="modern-grid-bg"></div>
                    <div class="b-content">
                        ${getLogoHTML('modern-icon')}
                        <div class="b-school">${data.school}</div>
                        <div class="b-title">${data.title}</div>
                        <div class="b-desc">${truncateText(data.description, 150)}</div>
                        <div class="b-details">
                            <div style="font-size:2rem; font-weight:bold; margin-bottom:10px;">
                                <i class="fa-regular fa-calendar" style="margin-right:15px; color:#ec4899;"></i> 
                                ${dateStr} às ${timeStr}
                            </div>
                            <div style="font-size:1.8rem; opacity:0.8;">
                                <i class="fa-solid fa-location-dot" style="margin-right:15px; color:#06b6d4;"></i> 
                                ${data.location || 'Online'}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else if (data.style === 'classic') {
            contentHTML = `
                <div class="banner-base banner-classic ${fontClass}">
                    <div class="b-content">
                        ${getLogoHTML('classic-icon')}
                        <div class="b-school">${data.school}</div>
                        <div class="b-title">${data.title}</div>
                        <div class="b-desc">"${truncateText(data.description, 120)} "</div>
                        <div class="b-details">
                           <span>${dateStr}</span>
                           <span>•</span>
                           <span>${timeStr}</span>
                        </div>
                        <div style="margin-top:20px; font-size:1.5rem; color:#cbd5e1;">${data.location}</div>
                    </div>
                </div>
            `;
        } else if (data.style === 'minimal') {
            // Minimal (Swiss)
            contentHTML = `
                <div class="banner-base banner-minimal ${fontClass}">
                    <div class="b-content">
                        <div class="b-header">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                                <div class="b-school">${data.school}</div>
                                ${getLogoHTML('minimal-icon')}
                            </div>
                            <div class="b-title">${data.title}</div>
                        </div>
                        <div class="b-body">
                           <div class="b-desc">${data.description}</div>
                        </div>
                        <div class="b-footer">
                             <div class="b-info-block">
                                <div class="b-label"><i class="fa-regular fa-calendar"></i> Quando</div>
                                <div class="b-value">${dateStr}<br>${timeStr}</div>
                             </div>
                             <div class="b-info-block" style="text-align:right;">
                                <div class="b-label" style="justify-content:flex-end;"><i class="fa-solid fa-location-dot"></i> Onde</div>
                                <div class="b-value">${data.location || 'Remoto'}</div>
                             </div>
                        </div>
                    </div>
                </div>
            `;
        } else if (data.style === 'creative') {
            contentHTML = `
                <div class="banner-base banner-creative ${fontClass}">
                    <div class="creative-bg-1"></div>
                    <div class="creative-bg-2"></div>
                    <div class="b-content">
                        <div style="text-align:center; margin-bottom:20px;">
                             ${getLogoHTML('creative-icon')}
                        </div>
                        <div class="b-school">${data.school}</div>
                        <div class="b-title">${truncateText(data.title, 60)}</div>
                        <div class="b-desc">${truncateText(data.description, 100)}</div>
                        
                        <div class="b-card">
                             <div style="font-size:2rem; font-weight:700; color:#6c5ce7;">
                                <i class="fa-regular fa-calendar-check"></i>
                             </div>
                             <div>
                                 <div style="font-size:1.5rem; font-weight:700; color:#2d3436; line-height:1.2;">${dateStr}</div>
                                 <div style="font-size:1.2rem; color:#636e72;">${timeStr} • ${data.location || 'Online'}</div>
                             </div>
                        </div>
                    </div>
                </div>
            `;
        }

        container.innerHTML = contentHTML;
    }

    function truncateText(text, length) {
        if (!text) return '';
        if (text.length <= length) return text;
        return text.substring(0, length) + '...';
    }

    function updateCountdown(eventDate) {
        const now = moment();
        const duration = moment.duration(eventDate.diff(now));
        const container = document.getElementById('countdownDisplay');
        if (!container) return; // safety check

        if (duration.asMilliseconds() <= 0) {
            container.innerHTML = '<div style="width:100%; text-align:center;">O evento já começou!</div>';
            return;
        }

        const days = Math.floor(duration.asDays());
        const hours = duration.hours();
        const minutes = duration.minutes();
        const seconds = duration.seconds();

        container.innerHTML = `
            <div class="count-box">
                <span class="count-val">${days}</span>
                <span class="count-label">Dias</span>
            </div>
            <div class="count-box">
                <span class="count-val">${hours}</span>
                <span class="count-label">Horas</span>
            </div>
            <div class="count-box">
                <span class="count-val">${minutes}</span>
                <span class="count-label">Min</span>
            </div>
             <div class="count-box">
                <span class="count-val">${seconds}</span>
                <span class="count-label">Seg</span>
            </div>
        `;
    }
});

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        const btn = document.getElementById('copyLinkBtn');
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check"></i>';
        setTimeout(() => {
            btn.innerHTML = originalHTML;
        }, 2000);
    });
}

function downloadBanner() {
    const banner = document.getElementById('banner-capture-area');

    html2canvas(banner, {
        backgroundColor: null,
        scale: 2 // high res
    }).then(canvas => {
        const link = document.createElement('a');
        link.download = 'convite-evento.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
    }).catch(err => {
        console.error("Banner generation failed: ", err);
        alert("Não foi possível gerar a imagem. Tente novamente.");
    });
}
