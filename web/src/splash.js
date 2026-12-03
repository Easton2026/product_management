// CoreStudio ??????
function enterProject() {
    const splash = document.getElementById('splash-screen');
    if (splash) {
        splash.classList.add('fade-out');
        setTimeout(() => {
            splash.remove();
        }, 500);
    }
}

