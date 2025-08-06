/*const toggleThemeButton = document.getElementById('toggle-theme');
const body = document.body;

toggleThemeButton.addEventListener('click', () => {
    const currentTheme = body.getAttribute('data-bs-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    body.setAttribute('data-bs-theme', newTheme);

    // Actualiza el texto del botón según el nuevo tema
    toggleThemeButton.textContent = `Cambiar a ${newTheme} mode`;
});*/

const html = document.getElementById("htmlPage");
const checkbox = document.getElementById("checkbox");
checkbox.addEventListener("change", () => {
    if(checkbox.checked){
        html.setAttribute("data-bs-theme", "dark");
    }else{
        html.setAttribute("data-bs-theme", "light");
    }
});