/**
 * Minimalist URL Shortener Client Script
 * Supabase PostgreSQL backend with live micro-interactions
 */

document.addEventListener('DOMContentLoaded', () => {
    // Form & Input Elements
    const shortenForm = document.getElementById('shortenForm');
    const urlInput = document.getElementById('urlInput');
    const customAliasInput = document.getElementById('customAliasInput');
    const pasteBtn = document.getElementById('pasteBtn');
    const submitBtn = document.getElementById('submitBtn');
    const btnSpinner = document.getElementById('btnSpinner');
    const domainPrefix = document.getElementById('domainPrefix');

    // Result Elements
    const resultCard = document.getElementById('resultCard');
    const resultShortUrl = document.getElementById('resultShortUrl');
    const resultOrigUrl = document.getElementById('resultOrigUrl');
    const copyResultBtn = document.getElementById('copyResultBtn');
    const qrResultBtn = document.getElementById('qrResultBtn');
    const openResultBtn = document.getElementById('openResultBtn');
    const resetBtn = document.getElementById('resetBtn');

    // QR Modal Elements
    const qrModal = document.getElementById('qrModal');
    const closeQrModalBtn = document.getElementById('closeQrModalBtn');
    const qrcodeContainer = document.getElementById('qrcodeContainer');
    const qrModalUrlText = document.getElementById('qrModalUrlText');
    const downloadQrBtn = document.getElementById('downloadQrBtn');

    // Toast Container
    const toastContainer = document.getElementById('toastContainer');

    let activeQrUrl = '';

    // Set dynamic domain prefix in slug input
    if (domainPrefix) {
        domainPrefix.textContent = `${window.location.host}/`;
    }

    // -------------------------------------------------------------
    // Toast Notification System
    // -------------------------------------------------------------
    function showToast(message, type = 'success', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast-msg toast-${type}`;

        let icon = '<i class="fa-solid fa-circle-check"></i>';
        if (type === 'error') icon = '<i class="fa-solid fa-circle-exclamation"></i>';

        toast.innerHTML = `${icon} <span>${escapeHtml(message)}</span>`;
        toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            setTimeout(() => toast.remove(), 250);
        }, duration);
    }

    function escapeHtml(text) {
        if (!text) return '';
        const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return text.replace(/[&<>"']/g, m => map[m]);
    }

    // -------------------------------------------------------------
    // Confetti Micro-interaction on URL generation
    // -------------------------------------------------------------
    function triggerConfetti() {
        if (typeof confetti === 'function') {
            confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.65 },
                colors: ['#2563eb', '#09090b', '#71717a', '#3b82f6']
            });
        }
    }

    // -------------------------------------------------------------
    // Copy to Clipboard with Animated Micro-interaction
    // -------------------------------------------------------------
    async function copyToClipboard(text, targetButton) {
        try {
            await navigator.clipboard.writeText(text);
            showToast('Short URL copied to clipboard!', 'success');

            if (targetButton) {
                const originalHtml = targetButton.innerHTML;
                targetButton.innerHTML = '<i class="fa-solid fa-check"></i> <span>Copied!</span>';
                targetButton.style.backgroundColor = '#10b981';
                targetButton.style.color = '#ffffff';

                setTimeout(() => {
                    targetButton.innerHTML = originalHtml;
                    targetButton.style.backgroundColor = '';
                    targetButton.style.color = '';
                }, 2000);
            }
        } catch (err) {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            showToast('Short URL copied to clipboard!', 'success');
        }
    }

    // -------------------------------------------------------------
    // Form Submit (Shorten URL)
    // -------------------------------------------------------------
    shortenForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const rawUrl = urlInput.value.trim();
        const customSlug = customAliasInput.value.trim();

        if (!rawUrl) {
            showToast('Please enter a destination URL.', 'error');
            urlInput.focus();
            return;
        }

        // Loading state
        submitBtn.disabled = true;
        btnSpinner.style.display = 'block';
        submitBtn.querySelector('.btn-content').style.display = 'none';

        try {
            const payload = { url: rawUrl };
            if (customSlug) {
                payload.custom_code = customSlug;
            }

            const response = await fetch('/api/shorten', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to shorten URL.');
            }

            // Populate Result Card
            resultShortUrl.textContent = data.short_url;
            resultShortUrl.href = data.short_url;
            resultOrigUrl.textContent = data.original_url;
            resultOrigUrl.title = data.original_url;
            openResultBtn.href = data.short_url;
            activeQrUrl = data.short_url;

            // Show result card with smooth animation & trigger confetti
            resultCard.style.display = 'block';
            triggerConfetti();

            // Scroll result into view
            resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            submitBtn.disabled = false;
            btnSpinner.style.display = 'none';
            submitBtn.querySelector('.btn-content').style.display = 'inline-flex';
        }
    });

    // Paste from clipboard
    pasteBtn.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            if (text) {
                urlInput.value = text;
                urlInput.focus();
                showToast('URL pasted from clipboard', 'success');
            }
        } catch (err) {
            showToast('Clipboard access denied. Please paste manually.', 'error');
        }
    });

    // Reset & Shorten Another
    resetBtn.addEventListener('click', () => {
        resultCard.style.display = 'none';
        urlInput.value = '';
        customAliasInput.value = '';
        urlInput.focus();
    });

    // Result Card Action Buttons
    copyResultBtn.addEventListener('click', () => {
        copyToClipboard(resultShortUrl.textContent, copyResultBtn);
    });

    qrResultBtn.addEventListener('click', () => {
        openQrModal(activeQrUrl);
    });

    // -------------------------------------------------------------
    // QR Code Modal
    // -------------------------------------------------------------
    function openQrModal(url) {
        if (!url) return;
        activeQrUrl = url;
        qrcodeContainer.innerHTML = '';
        qrModalUrlText.textContent = url;

        if (typeof QRCode !== 'undefined') {
            new QRCode(qrcodeContainer, {
                text: url,
                width: 180,
                height: 180,
                colorDark: '#09090b',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.H
            });
        }

        qrModal.style.display = 'flex';
    }

    function closeQrModal() {
        qrModal.style.display = 'none';
        qrcodeContainer.innerHTML = '';
    }

    closeQrModalBtn.addEventListener('click', closeQrModal);
    qrModal.addEventListener('click', (e) => {
        if (e.target === qrModal) closeQrModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && qrModal.style.display === 'flex') {
            closeQrModal();
        }
    });

    downloadQrBtn.addEventListener('click', () => {
        const img = qrcodeContainer.querySelector('img');
        const canvas = qrcodeContainer.querySelector('canvas');

        let dataUrl = '';
        if (img && img.src) {
            dataUrl = img.src;
        } else if (canvas) {
            dataUrl = canvas.toDataURL('image/png');
        }

        if (dataUrl) {
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = `qrcode-${activeQrUrl.split('/').pop() || 'link'}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            showToast('QR Code downloaded!', 'success');
        } else {
            showToast('Unable to export QR code.', 'error');
        }
    });
});
