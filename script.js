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

    document.getElementById('eventForm').addEventListener('submit', function (e) {
        e.preventDefault();

        const school = document.getElementById('eventSchool').value;
        const title = document.getElementById('eventTitle').value;
        const description = document.getElementById('eventDescription').value;
        const location = document.getElementById('eventLocation').value;
        const date = document.getElementById('eventDate').value;
        const time = document.getElementById('eventTime').value;
        const timezone = document.getElementById('timezone').value;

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
            googleCalendarUrl
        };

        // Display in UI
        displayResult(eventData);

        // Populate hidden banner for potential download
        createBanner(eventData);

        // Scroll to result
        setTimeout(() => {
            const resultEl = document.getElementById('result');
            resultEl.scrollIntoView({ behavior: 'smooth' });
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
        const diff = data.eventDateTime.diff(now);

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
                        <div style="font-size: 0.9rem; color: var(--secondary-color); margin-bottom: 4px; font-weight: 600;">${data.school}</div>
                        <h2 class="result-title">${data.title}</h2>
                    </div>
                    <span style="background: rgba(99, 102, 241, 0.2); padding: 4px 12px; border-radius: 20px; font-size: 0.8rem; border: 1px solid var(--primary-color);">
                        ${data.eventDateTime.format('ddd, D MMM')}
                    </span>
                </div>

                <div class="info-row">
                    <div class="info-icon"><i class="fa-regular fa-clock"></i></div>
                    <div>
                        <strong>${data.eventDateTime.format('HH:mm')}</strong>
                        <div style="font-size: 0.85rem; opacity: 0.7;">${data.timezone}</div>
                    </div>
                </div>

                ${data.location ? `
                <div class="info-row">
                    <div class="info-icon"><i class="fa-solid fa-location-dot"></i></div>
                    <div>${data.location}</div>
                </div>
                ` : ''}

                ${data.description ? `
                <div class="info-row">
                    <div class="info-icon"><i class="fa-solid fa-align-left"></i></div>
                    <div>${data.description}</div>
                </div>
                ` : ''}

                <div class="countdown" id="countdownDisplay"></div>

                <div class="actions">
                    <a href="${data.googleCalendarUrl}" target="_blank" class="btn-primary" style="text-decoration: none; flex: 1;">
                        <i class="fa-brands fa-google"></i> Adicionar ao Google Agenda
                    </a>
                </div>

                <div class="share-section">
                    <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 8px;">Compartilhar Evento</p>
                    <div class="share-grid">
                        <a href="https://wa.me/?text=${shareTextBr}" target="_blank" class="btn-share btn-whatsapp">
                            <i class="fa-brands fa-whatsapp"></i> WhatsApp
                        </a>
                        <a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" target="_blank" class="btn-share btn-facebook">
                            <i class="fa-brands fa-facebook"></i> Facebook
                        </a>
                        <button onclick="downloadBanner()" class="btn-share btn-instagram">
                            <i class="fa-brands fa-instagram"></i> Post / Baixar
                        </button>
                    </div>
                </div>

                <div class="copy-area">
                    <div style="display: flex; gap: 8px;">
                         <input type="text" readonly value="${data.googleCalendarUrl}" class="copy-input">
                         <button id="copyLinkBtn" class="btn-secondary" onclick="copyToClipboard('${data.googleCalendarUrl}')" style="min-width: 40px; padding: 0.5rem;">
                            <i class="fa-regular fa-copy"></i>
                         </button>
                    </div>
                </div>
            </div>
        `;

        resultContainer.innerHTML = html;
        resultContainer.classList.add('visible');

        updateCountdown(data.eventDateTime);
        countdownInterval = setInterval(() => {
            updateCountdown(data.eventDateTime);
        }, 1000);
    }

    function createBanner(data) {
        const bannerContainer = document.getElementById('banner-capture-area');
        bannerContainer.innerHTML = `
            <div class="banner-content">
                <div class="banner-decoration top"></div>
                <div class="banner-decoration bottom"></div>
                
                <!-- Generic Image / Icon Wrapper -->
                <div style="position: absolute; right: 30px; top: 30px; font-size: 8rem; color: rgba(255,255,255,0.05); transform: rotate(15deg);">
                    <i class="fa-solid fa-graduation-cap"></i>
                </div>

                <div class="banner-header">
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                         <i class="fa-solid fa-graduation-cap" style="font-size: 2rem; color: var(--secondary-color);"></i>
                         <div style="font-size: 1.4rem; font-weight: bold; color: #fff; letter-spacing: 1px;">${data.school}</div>
                    </div>
                    <div style="width: 50px; height: 4px; background: var(--secondary-color); margin-bottom: 20px; border-radius: 2px;"></div>
                    <h1 style="font-size: 3rem; color: white; text-shadow: 0 4px 10px rgba(0,0,0,0.3); word-wrap: break-word;">${data.title}</h1>
                </div>

                <div class="banner-info" style="z-index: 2;">
                    <div class="banner-row">
                        <i class="fa-regular fa-calendar"></i>
                        <span>${data.eventDateTime.format('D [de] MMMM [de] YYYY')}</span>
                    </div>
                    <div class="banner-row">
                        <i class="fa-regular fa-clock"></i>
                        <span>${data.eventDateTime.format('HH:mm')} (${data.timezone})</span>
                    </div>
                    ${data.location ? `
                    <div class="banner-row">
                        <i class="fa-solid fa-location-dot"></i>
                        <span>${data.location}</span>
                    </div>
                    ` : ''}
                </div>

                <div class="banner-footer">
                    Criado com Criador de Eventos Escolares
                </div>
            </div>
        `;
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
