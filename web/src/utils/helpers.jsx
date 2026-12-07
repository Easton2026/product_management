// CoreStudio ??????
(() => {
function charToPinyinInitials(str) {
            if (!str) return '';
            let result = '';
            for (let i = 0; i < str.length; i++) {
                const char = str.charAt(i);
                const code = str.charCodeAt(i);
                if (code < 128) {
                    result += char.toLowerCase();
                } else {
                    result += window.CoreStudioPinyinDict[char] || char.toLowerCase();
                }
            }
            return result;
        }

        function formatBytes(bytes, decimals = 2) {
            if (bytes === 0) return '0 Bytes';
            const k = 1024;
            const dm = decimals < 0 ? 0 : decimals;
            const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
            const i = Math.floor(Math.log(bytes) / Math.log(k));
            return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
        }

function highlightText(text, query) {
            if (!query.trim()) return text;
            const regex = new RegExp(`(${query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
            const parts = text.split(regex);
            return parts.map((part, index) =>
                regex.test(part)
                    ? React.createElement('span', { key: index, className: 'search-highlight' }, part)
                    : part
            );
        }

window.CoreStudioUtils = {
    charToPinyinInitials,
    formatBytes,
    highlightText
};
})();

