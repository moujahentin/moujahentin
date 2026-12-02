(() => {
  'use strict';
  const frame=document.getElementById('content-frame');
  const nav=document.querySelector('.site-nav');
  const radio=document.getElementById('radio');
  const station=document.getElementById('station');
  const radioStatus=document.getElementById('radio-status');

  function initializeNavigation(){
    if(!frame||!nav)return;
    const links=[...nav.querySelectorAll('a[data-page]')];
    const markActive=page=>links.forEach(link=>link.dataset.page===page?link.setAttribute('aria-current','page'):link.removeAttribute('aria-current'));
    links.forEach(link=>link.addEventListener('click',()=>markActive(link.dataset.page)));
    frame.addEventListener('load',()=>{
      try{
        const doc=frame.contentDocument,page=new URL(frame.contentWindow.location.href).pathname.split('/').pop().replace(/\.html$/,'');
        if(links.some(link=>link.dataset.page===page))markActive(page);
        if(doc){document.title=`${doc.title} | Dimitrios Manos`;initializeCollapsibles(doc);loadLessons(doc);initializeAssistant(doc);}
        if(typeof window.gtag==='function')window.gtag('event','page_view',{page_path:`/${page}.html`,page_title:doc?.title||page});
      }catch(error){/* A cross-origin frame cannot update parent navigation. */}

    });

  }

  function initializeRadio(){
    if(!radio||!station)return;
    station.addEventListener('change',()=>{
      radio.src=station.value;
      if(radioStatus)radioStatus.textContent='Connecting…';
      radio.play().then(()=>{if(radioStatus)radioStatus.textContent='';}).catch(()=>{if(radioStatus)radioStatus.textContent='Stream unavailable. Try another station or press Play.';});
    });
    radio.addEventListener('error',()=>{if(radioStatus)radioStatus.textContent='Stream unavailable. Try another station.';});
  }

  function initializeCollapsibles(root=document){
    root.querySelectorAll('.collapsible').forEach(button=>{
      if(button.dataset.initialized)return;
      button.dataset.initialized='true';
      button.addEventListener('click',()=>{const panel=button.nextElementSibling,expanded=button.getAttribute('aria-expanded')==='true';button.setAttribute('aria-expanded',String(!expanded));if(panel)panel.hidden=expanded;});
    });
  }

  async function loadLessons(root=document){
    const container=root.querySelector('.semesters'),template=root.querySelector('#lessons-card');
    if(!container||!template||container.dataset.loaded)return;
    container.dataset.loaded='true';
    try{
      const response=await fetch(new URL('../lessons.json',root.baseURI));
      if(!response.ok)throw new Error(`HTTP ${response.status}`);
      const lessons=await response.json(),fragment=document.createDocumentFragment();
      lessons.forEach(lesson=>{
        const card=template.content.firstElementChild.cloneNode(true);
        card.querySelector('h3').textContent=lesson.name;
        const img=card.querySelector('img');img.src=lesson.photo;img.alt=`${lesson.Semester} semester: ${lesson.name}`;img.loading='lazy';
        card.querySelector('.age').textContent=lesson.created;
        card.querySelector('.Semester').textContent=`${lesson.Semester} Semester`;
        card.querySelector('.description').textContent=lesson.description;
        const link=card.querySelector('.lesson-link');link.href=`https://github.com/moujahentin/moujahentin/tree/main/iek/${encodeURIComponent(lesson.Semester)}/${encodeURIComponent(lesson.id)}/`;link.querySelector('.name').textContent=lesson.name;
        fragment.appendChild(card);
      });
      container.appendChild(fragment);initializeLessonFilters(root);
    }catch(error){container.innerHTML='<p class="load-error" role="alert">The education archive could not load. Please refresh the page or browse the coursework repository directly.</p>';console.error('Failed to load lessons.json:',error);}
  }

  function initializeLessonFilters(root=document){
    const buttons=[...root.querySelectorAll('.filter-nav [data-filter]')],cards=[...root.querySelectorAll('.lessons-card')];
    if(!buttons.length||!cards.length)return;
    buttons.forEach(button=>button.addEventListener('click',()=>{
      const filter=button.dataset.filter;
      buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      cards.forEach(card=>{card.hidden=filter!=='all'&&!card.querySelector('.Semester').textContent.startsWith(filter);});
    }));
  }

  function initializeAssistant(root=document){
    const form=root.querySelector('#assistant-form');
    if(!form||form.dataset.initialized)return;
    form.dataset.initialized='true';
    const input=form.querySelector('#input'),output=root.querySelector('#response'),status=root.querySelector('#assistant-status'),button=form.querySelector('button[type="submit"]');
    // This intentionally preserves the existing public demo endpoint and request authentication behavior.
    const endpoint='https://margy-unconceptual-catabolically.ngrok-free.dev',apiKey='WIN_TEST_SECRET';
    form.addEventListener('submit',async event=>{
      event.preventDefault();const prompt=input.value.trim();if(!prompt||!output||!button)return;
      input.value='';output.textContent='';status.textContent='Sending request…';button.disabled=true;
      try{
        const response=await fetch(`${endpoint}/api/llm`,{method:'POST',headers:{'Content-Type':'application/json','x-api-key':apiKey},body:JSON.stringify({prompt})});
        if(!response.ok)throw new Error(`The assistant returned HTTP ${response.status}.`);
        const data=await response.json();output.textContent=data.response||JSON.stringify(data,null,2);status.textContent='Response received.';
      }catch(error){output.textContent=`Unable to reach the assistant: ${error.message}`;status.textContent='Request failed. The local assistant may be offline.';}
      finally{button.disabled=false;}
    });
  }

  initializeNavigation();initializeRadio();
})();
