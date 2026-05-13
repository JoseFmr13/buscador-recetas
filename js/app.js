// URL 1: https://www.themealdb.com/api/json/v1/1/categories.php
// URL 2: https://www.themealdb.com/api/json/v1/1/filter.php?c=Beef
// URL 3: https://themealdb.com/api/json/v1/1/lookup.php?i=52772


function iniciarApp(){
    const selectCategorias = document.querySelector('#categorias');
    
    if(selectCategorias){
        selectCategorias.addEventListener('change', seleccionarCategoria );
        obtenerCategorias();
    }

    const favoritosDiv = document.querySelector('.favoritos');
    if(favoritosDiv) obtenerFavoritos();

    const resultado = document.querySelector('#resultado');
    const modal = new bootstrap.Modal('#modal', {});
    
    // Funciones
    function obtenerCategorias(){

        const url = 'https://www.themealdb.com/api/json/v1/1/categories.php';
        fetch(url)
            .then( respuesta => respuesta.json() )
            .then( resultado => mostrarCategorias(resultado.categories) )
            .catch( error => console.log(error) )
    }

    function mostrarCategorias(categorias = []){

        categorias.forEach( categoria => {
            const { strCategory } = categoria;
            const option = document.createElement('OPTION');
            option.textContent = strCategory;
            option.value = strCategory;
            selectCategorias.appendChild(option);
        });

    }

    async function seleccionarCategoria(e){
        const categoria = e.target.value;
        const url = `https://www.themealdb.com/api/json/v1/1/filter.php?c=${categoria}`;
        Spinner();
        // fetch(url)
        //     .then( respuesta => respuesta.json() )
        //     .then( resultado => mostrarRecetas(resultado.meals))
        //     .catch( error => console.log(error))   
        try {
            const respuesta = await fetch(url);
            const resultado = await respuesta.json();
            // Esperamos a que la función de mostrar termine (ahora es async)
            await mostrarRecetas(resultado.meals);
        } catch (error) {
            console.log(error);
        } 

    }

    async function mostrarRecetas(recetas = []){
        // 1. Crear promesas para precargar las imágenes
        const promesasImagenes = recetas.map(receta => {
            return new Promise((resolve) => {
                const img = new Image();
                img.src = receta.strMealThumb ?? receta.img;
                img.onload = resolve; // Éxito
                img.onerror = resolve; // Si falla la imagen, resolvemos igual para no trabar la web
            });
        });

        // 2. PAUSA: No sigue hasta que todas las fotos estén en la memoria del navegador
        await Promise.all(promesasImagenes);
        limpiarHTML(resultado);

        const heading = document.createElement('H2');
        heading.classList.add('text-center', 'text-black', 'my-5', 'resultado-recetas');
        heading.textContent = recetas.length ? 'Resultados' : 'No hay Resultados';
        
        resultado.appendChild(heading);

        // Iterar en los resultados
        recetas.forEach( receta => {
            const { idMeal, strMeal, strMealThumb } = receta;

            const recetaContenedor = document.createElement('DIV');
            recetaContenedor.classList.add('col-md-4');

            const recetaCard = document.createElement('DIV');
            recetaCard.classList.add('card', 'mb-4');

            const recetaImagen = document.createElement('IMG');
            recetaImagen.classList.add('card-img-top');
            recetaImagen.alt = `Imagen de la receta ${strMeal ?? receta.title}`;
            recetaImagen.src = strMealThumb ?? receta.img;

            const recetaCardBody = document.createElement('DIV');
            recetaCardBody.classList.add('card-body');

            const recetaHeading = document.createElement('H3');
            recetaHeading.classList.add('card-title', 'mb-3');
            recetaHeading.textContent = strMeal ?? receta.title;

            const recetaButton = document.createElement('BUTTON');
            recetaButton.classList.add('btn', 'btn-danger', 'w-100');
            recetaButton.textContent = 'Ver Receta';
            // recetaButton.dataset.bsTarget = '#modal';
            // recetaButton.dataset.bdToggle = "#modal";
            recetaButton.onclick = function (){
                seleccionarReceta(idMeal ?? receta.id);                
            }
            // Inyectar en el codigo HTML 
            recetaCardBody.appendChild(recetaHeading);
            recetaCardBody.appendChild(recetaButton);

            recetaCard.appendChild(recetaImagen);
            recetaCard.appendChild(recetaCardBody);

            recetaContenedor.appendChild(recetaCard);

            resultado.appendChild(recetaContenedor);

        });
    }

    function seleccionarReceta(id){
        const url = `https://themealdb.com/api/json/v1/1/lookup.php?i=${id}`;

        fetch(url)
            .then( respuesta => respuesta.json() )
            .then( resultado => mostrarRecetaModal(resultado.meals[0]) )
            .catch( error => console.log(error))     
    }   

    function mostrarRecetaModal(receta){

        const { idMeal, strInstructions, strMeal, strMealThumb } = receta;

        // Añadir contenido al modal
        const modalTitle = document.querySelector('.modal .modal-title');
        const modalBody = document.querySelector('.modal .modal-body');
        
        modalTitle.textContent = strMeal;
        modalBody.innerHTML = `
            <img class="img-fluid" src="${strMealThumb}" alt="Receta ${strMeal}" />
            <h3 class="my-3">Instrucciones</h3>
            <p>${strInstructions}</p>
            <h3 class="my-3">Ingredientes y Cantidades</h3>
        `;


        const listGroup = document.createElement('UL');
        listGroup.classList.add('list-group');

        // Mostrar cantidads e ingredientes
        for(let i = 1; i <= 20; i++){
            if( receta[`strIngredient${i}`] ){
                const ingrediente = receta[`strIngredient${i}`];
                const cantidad = receta[`strMeasure${i}`]

                const ingredienteLi = document.createElement('LI');
                ingredienteLi.classList.add('list-group-item');
                ingredienteLi.textContent = `${ingrediente} - ${cantidad}`;
                
                listGroup.appendChild(ingredienteLi);
            }
        }
        
        modalBody.appendChild(listGroup);

        const modalFooter = document.querySelector('.modal-footer');
        limpiarHTML(modalFooter);
        // Botones de cerrar y favorito
        const btnFavorito = document.createElement('BUTTON');
        btnFavorito.classList.add('btn', 'btn-danger', 'col');
        btnFavorito.textContent = existeStorage(idMeal) ? 'Eliminar Favorito' : 'Guardar Favorito';

        // Almacenar en localStorage
        btnFavorito.onclick = function(){
            if(existeStorage(idMeal)) {
                eliminarFavorito(idMeal);
                btnFavorito.textContent = 'Guardar Favorito';
                obtenerFavoritos();
                mostrarToast('Eliminado Correctamente');
                return;
            }
            agregarFavorito({
                id: idMeal,
                title: strMeal,
                img: strMealThumb
            });
            btnFavorito.textContent = 'Eliminar Favorito';
            obtenerFavoritos();
            mostrarToast('Agregado Correctamente');
        }


        const btnCerrarModal = document.createElement('BUTTON');
        btnCerrarModal.classList.add('btn', 'btn-secondary', 'col');
        btnCerrarModal.textContent = 'Cerrar';
        btnCerrarModal.onclick = function(){
            modal.hide();
        }
        modalFooter.appendChild(btnFavorito);
        modalFooter.appendChild(btnCerrarModal);

        // Muestra el modal
        modal.show();
    }

    function agregarFavorito( receta ){
        const favoritos = JSON.parse(localStorage.getItem('favoritos')) ?? []
        localStorage.setItem('favoritos', JSON.stringify([...favoritos, receta]));
    }   

    function eliminarFavorito( id ){
        const favoritos = JSON.parse(localStorage.getItem('favoritos') ?? []);
        const nuevosFavoritos = favoritos.filter(favorito => favorito.id !== id);
        localStorage.setItem('favoritos', JSON.stringify(nuevosFavoritos));
    }

    function existeStorage(id){
        const favoritos = JSON.parse(localStorage.getItem('favoritos')) ?? [];
        return favoritos.some( favorito => favorito.id === id );
        
    }

    function mostrarToast(mensaje){
        const toastDiv = document.querySelector('#toast');
        const toastBody = document.querySelector('.toast-body');
        const toast = new bootstrap.Toast(toastDiv);
        toastBody.textContent = mensaje;
        toast.show();
    }

    function obtenerFavoritos(){
        const favoritos = JSON.parse(localStorage.getItem('favoritos')) ?? [];

        if(favoritos.length){
            mostrarRecetas(favoritos);
            return;
        }
        const noFavoritos = document.createElement('P');
        noFavoritos.textContent = 'No hay Favoritos aun';
        noFavoritos.classList.add('fs-4', 'text-center', 'font-bold', 'mt-5');
        favoritosDiv.appendChild(noFavoritos)

    }

    function limpiarHTML(selector){
        while(selector.firstChild){
            selector.removeChild(selector.firstChild);
        }
    }

    function Spinner(){
        limpiarHTML(resultado);
        const divSpinner = document.createElement('DIV');
        divSpinner.classList.add('sk-fading-circle');
        divSpinner.innerHTML = `
            <div class="sk-circle1 sk-circle"></div>
            <div class="sk-circle2 sk-circle"></div>
            <div class="sk-circle3 sk-circle"></div>
            <div class="sk-circle4 sk-circle"></div>
            <div class="sk-circle5 sk-circle"></div>
            <div class="sk-circle6 sk-circle"></div>
            <div class="sk-circle7 sk-circle"></div>
            <div class="sk-circle8 sk-circle"></div>
            <div class="sk-circle9 sk-circle"></div>
            <div class="sk-circle10 sk-circle"></div>
            <div class="sk-circle11 sk-circle"></div>
            <div class="sk-circle12 sk-circle"></div>
        `;

        resultado.appendChild(divSpinner);

    }

}


document.addEventListener('DOMContentLoaded', iniciarApp);


