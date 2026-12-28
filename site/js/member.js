(() => {
  const account = document.querySelector('#account');
  const local = location.origin === 'http://127.0.0.1:5191';
  const product = 'Фитнес мышц тазового дна';
  let state;
  // Public preview stores only demo choices. No video permissions or payment credentials.
  function preview(action) {
    const key = 'intimate-center.fitness.preview.v1';
    const profile = JSON.parse(localStorage.getItem(key) || 'null') ||
      {registered:false, active:false, order:null, done:[]};
    if (action === 'register') profile.registered = true;
    if (action === 'login' || action === 'register') profile.active = profile.registered;
    if (action === 'logout') profile.active = false;
    if (action === 'buy' && profile.active && !profile.order) profile.order = Date.now();
    if (profile.active && profile.order && action?.startsWith('toggle/')) {
      const id = action.slice(7);
      profile.done = profile.done.includes(id) ? profile.done.filter(n => n !== id) : [...profile.done, id];
    }
    if (action) localStorage.setItem(key, JSON.stringify(profile));
    return profile.active ? profile : {registered:profile.registered,active:false};
  }
  if (!local && account) document.querySelector('.demo-note').textContent =
    'Демоверсия без списания денег. Профиль и прогресс сохраняются в этом браузере. Платные видео закрыты.';
  async function request(action) {
    if (!local) return preview(action);
    const res = await fetch('/demo/' + (action || 'state'), action ?
      {method:'POST', headers:{'X-Preview':'1'}} : {cache:'no-store'});
    if (!res.ok) throw new Error('Session unavailable');
    return res.json();
  }
  const items = {
    fitness: {group:'fitness', title:product, info:'4 программы · 14 тренировок', image:'fitness-portrait.png', url:'fitness.html', action:'Купить доступ'},
    cortisol: {group:'books', title:'Кортизоловое тело', info:'Печатная книга и аудиоверсия · 3 500 ₽', image:'book-cortisol.jpg', url:'book-cortisol.html', action:'Заказать'},
    art: {group:'books', title:'Art book', info:'Печатное издание · 18+ · 8 000 ₽', image:'art-books-3.jpg', url:'book-artbook.html', action:'Предзаказ'},
    audio: {group:'audio', title:'Аудиотренировки', info:'Доступ на месяц · До 10 практик', image:'line-audio.png', url:'audio.html#free', action:'Купить доступ'},
    museum: {group:'museum', title:'Музей тренажёров Кегеля', info:'Бессрочный билет · 150 ₽', image:'museum-kate.jpg', url:'museum.html#catalog', action:'Купить билет'}
  };
  const categories = {fitness:'Тренировки',books:'Книги',audio:'Аудиоматериалы',museum:'Музей'};
  const ordersKey = 'center.demo.orders.v1';
  const date = t => new Date(t).toLocaleDateString('ru-RU');
  function expires(t) {
    const d = new Date(t);
    const day = d.getDate();
    d.setMonth(d.getMonth()+1,1);
    d.setDate(Math.min(day,new Date(d.getFullYear(), d.getMonth()+1, 0).getDate()));
    return d.getTime();
  }
  function records() {
    if (!state.active) return [];
    const list = JSON.parse(localStorage.getItem(ordersKey)||'[]').filter(r =>
      Object.hasOwn(items,r.id) && r.id!=='fitness' && Number.isFinite(r.time));
    if (state.order) list.push({id:'fitness', time:state.order});
    return list.sort((a,b)=>b.time-a.time);
  }
  const current = (list,id) => list.find(r=>r.id===id && (id!=='audio'||expires(r.time)>Date.now()));
  const link = (url,label) => '<a class="btn btn--sm" href="'+url+'">'+label+' →</a>';
  const button = (action,label) => '<button class="btn btn--sm" data-action="'+action+'">'+label+' →</button>';
  function render() {
    const list = records();
    const hash = location.hash.slice(1);
    const id = hash==='buy'?'fitness':hash.replace(/^buy-/,'');
    const buying = hash.startsWith('buy') && Object.hasOwn(items,id) && !current(list,id);
    const login = state.registered ? button('login','Войти') : button('register','Зарегистрироваться');
    document.querySelector('.exit').hidden = !state.active;
    document.querySelector('.demo-note').textContent = 'Демоверсия · Деньги не списываются, заказы не отправляются. '+(local?'Профиль действует до перезапуска сервера.':'Данные хранятся в этом браузере. Платные видео закрыты.');
    if (buying) {
      const item=items[id];
      const note = {books:'Печатное издание. В демоверсии доставка и аудиофайлы недоступны.', audio:'Аудиофайлы пока не подключены. В кабинете появится срок действия доступа.', museum:'Билет откроет все разделы виртуального музея.', fitness:local?'Откроются четыре программы.':'Можно проверить прогресс без просмотра закрытых видео.'};
      account.innerHTML='<section class="offer"><div><small>Оформление покупки</small><h2>'+item.title+'</h2><p>'+item.info+'</p><p>'+note[item.group]+'</p>'+
        (state.active?'<p><strong>К списанию 0 ₽</strong></p>'+button('buy-'+id,'Подтвердить в демоверсии'):'<p>Для покупки нужен демопрофиль.</p>'+login)+
        '<a class="cancel" href="#'+item.group+'">Отменить</a></div><img src="assets/img/'+item.image+'" alt=""></section>';
      return;
    }
    const group=Object.hasOwn(categories,hash)?hash:'';
    const page=hash==='history'||hash==='mine'?hash:'all';
    const nav=Object.entries({all:'Обзор',mine:'Мои материалы',history:'История операций'}).map(([key,name])=>
      '<a href="#'+key+'" '+(page===key?'aria-current="page"':'')+'>'+name+'</a>').join('');
    const top='<nav class="member-nav" aria-label="Личный кабинет">'+nav+'</nav>';
    const guest=state.active?'':'<div class="member-login"><p>Сохраняйте покупки и прогресс в демопрофиле.</p>'+login+'</div>';
    if(page==='history'){
      account.innerHTML=top+guest+'<section class="operations"><h2>История операций</h2>'+
        (list.map(r=>'<div><time>'+new Date(r.time).toLocaleString('ru-RU')+'</time><strong>'+items[r.id].title+'</strong><span>Демо · '+(r.id==='art'?'Предзаказ':'Успешно')+'</span><b>0 ₽</b></div>').join('')||'<p>Операций пока нет.</p>')+'</section>';
      return;
    }
    const audio=current(list,'audio');
    const count=['art','cortisol'].filter(k=>current(list,k)).length;
    const captions={
      fitness:state.order?state.done.length+' из 14 пройдено':'3 бесплатных видео',
      books:count?'Заказано · '+count:'2 издания',
      audio:audio?'До '+date(expires(audio.time)):'Доступ на месяц',
      museum:current(list,'museum')?'Билет активен':'1 раздел бесплатно'
    };
    const tiles=Object.entries(categories).map(([key,label])=>
      '<a class="member-tile tile-'+key+'" href="#'+(group===key?'all':key)+'" '+(key===group?'aria-current="true"':'')+'><img src="assets/img/line-'+key+'.png" alt=""><strong>'+label+'</strong><span>'+captions[key]+'</span></a>').join('');
    const rows=Object.entries(items).map(([key,item])=>{
      const owned=current(list,key);
      if ((page==='mine'&&!owned)||(group&&group!==item.group)) return '';
      const status = {fitness:state.order?'Пройдено '+state.done.length+' из 14':'',audio:audio?'До '+date(expires(audio.time)):'Срок истёк',art:'Предзаказ · Демо',cortisol:'Заказ оформлен · Демо',museum:'Бессрочный билет'};
      const href=key==='fitness'?(owned?'fitness.html#library':'fitness.html#programs'):item.url;
      const label=key==='museum'?'В музей':key==='fitness'?(owned?'К тренировкам':'Пробные видео'):key==='audio'?'Программа':'О книге';
      const note=key==='audio'?' · Записи пока недоступны':'';
      return '<article class="member-row"><img src="assets/img/'+item.image+'" alt=""><div><h3>'+item.title+'</h3><p>'+item.info+note+'</p>'+
        (owned||list.some(r=>r.id===key)?'<b>'+status[key]+'</b>':'')+
        (key==='fitness'&&owned?'<progress aria-label="Прогресс тренировок" value="'+state.done.length+'" max="14"></progress>':'')+
        '</div><div class="member-actions">'+(owned?link(href,label):'<a class="details" href="'+href+'">'+label+'</a>'+link('#buy-'+key,item.action))+'</div></article>';
    }).join('');
    account.innerHTML=top+guest+(page==='all'?'<div class="member-tiles">'+tiles+'</div>':'')+
      '<section class="member-list"><h2>'+(categories[group]||(page==='mine'?'Мои материалы':'Все материалы'))+'</h2>'+
      (rows||'<p>Здесь появятся ваши покупки и заказы.</p>'+link('#all','К каталогу'))+'</section>';
  }
  function library() {
    const cta = document.querySelector('[data-purchase]');
    if (!cta || !state.order) return;
    const offer = document.querySelector('.fitness-offer');
    const cards = [...document.querySelectorAll('.fitness-panel [data-id]')];
    const next = cards.find(card => !state.done.includes(card.dataset.id));
    const progress = offer.querySelector('progress');
    progress.hidden = false;
    progress.value = state.done.length;
    offer.querySelector('.offer-terms').textContent = 'Пройдено '+state.done.length+' из '+cards.length;
    offer.querySelector('#access-title').textContent = next ? 'Ваш прогресс' : 'Все занятия пройдены';
    offer.querySelector('.offer-copy').textContent = next
      ? 'Следующее занятие — '+next.querySelector('[data-lesson-title]').textContent
      : 'Вы можете вернуться к любому упражнению.';
    offer.querySelector('.offer-note').textContent = local ? 'Демоверсия · Прогресс сохраняется после просмотра.' :
      'Демоверсия · Отмечайте занятия вручную. Платные видео закрыты.';
    offer.querySelector('.offer-links a:last-child').hidden = false;
    document.querySelector('.fitness-jump').textContent = 'Мой прогресс ↓';
    document.querySelector('#programs-title').textContent = 'Мои тренировки';
    document.querySelector('.fitness-access .lead').textContent = local ?
      'Выберите программу и откройте занятие.' : 'В демоверсии можно отмечать пройденные занятия без просмотра закрытых видео.';
    cta.href = '#library';
    cta.textContent = next ? 'Продолжить тренировку →' : 'К программам ↑';
    cta.onclick = next ? event => {
      event.preventDefault();
      const card = document.querySelector('.fitness-panel [data-id="'+next.dataset.id+'"]');
      const panel = card.closest('.fitness-panel');
      document.querySelector('[aria-controls="'+panel.id+'"]').click();
      const target = card.querySelector('.lesson-check') || card;
      target.focus({preventScroll:true});
      card.scrollIntoView({block:'center'});
      if (local) card.click();
    } : null;
    if (!local) {
      document.querySelectorAll('.fitness-paid').forEach(card => {
        card.querySelector('.mat-card__type').textContent = 'Видео закрыто';
        let toggle = card.querySelector('button');
        if (!toggle) {
          toggle = document.createElement('button');
          toggle.className = 'lesson-check';
          toggle.addEventListener('click', () => update('toggle/'+card.dataset.id).catch(() => {
            toggle.textContent = 'Не удалось сохранить';
          }));
          card.append(toggle);
        }
        const checked = state.done.includes(card.dataset.id);
        toggle.setAttribute('aria-pressed', String(checked));
        toggle.textContent = checked ? '✓ Пройдено' : 'Отметить как пройденное';
      });
      return;
    }
    document.querySelectorAll('.fitness-paid').forEach(card => {
      const a = document.createElement('a');
      a.className = 'mat-card';
      a.dataset.id = card.dataset.id;
      a.dataset.fitnessVideo = '';
      a.href = '/demo/video/'+a.dataset.id;
      a.append(...card.childNodes);
      a.querySelector('.mat-card__type').textContent = state.done.includes(a.dataset.id)?'✓ Пройдено':'Доступно';
      a.querySelector('.mat-card__body').insertAdjacentHTML('afterbegin','<span class="mat-card__play" aria-hidden="true"></span>');
      card.replaceWith(a);
    });
  }
  async function update(action) {
    const purchase=action?.startsWith('buy-') ? action.slice(4) : null;
    state = await request(purchase ? (purchase==='fitness'?'buy':undefined) : action);
    if (purchase && state.active && Object.hasOwn(items,purchase) && purchase!=='fitness') {
      const list=records().filter(r=>r.id!=='fitness');
      if(!current(list,purchase)) {
        list.push({id:purchase,time:Date.now()});
        localStorage.setItem(ordersKey,JSON.stringify(list));
      }
    }
    if (state.active && current(records(),'museum')) localStorage.setItem('center.demo.ticket','1');
    else localStorage.removeItem('center.demo.ticket');
    if (state.active) {
      document.querySelectorAll('button[data-login]:not(.icon-btn)').forEach(b=>b.textContent='Мой кабинет');
    } else if (account) {
      document.querySelectorAll('button[data-login]:not(.icon-btn)').forEach(b=>b.textContent='Войти');
    }
    if (account) {
      if (purchase || action==='logout') {
        history.replaceState(null,'',purchase?'account.html#mine':'account.html');
      }
      render();
    } else library();
  }
  if (account) {
    window.addEventListener('hashchange',()=>{
      if (!state) return;
      render();
      if(location.hash.startsWith('#buy')) window.scrollTo(0,0);
    });
    document.addEventListener('click',async e=>{
      const btn=e.target.closest('[data-action]');
      if(!btn)return;
      btn.disabled=true;
      const msg=document.querySelector('#message');
      msg.textContent='';
      try { await update(btn.dataset.action); }
      catch { msg.textContent='Не удалось обновить кабинет. Перезагрузите страницу.'; }
      finally { btn.disabled=false; }
    });
  } else {
    const video=document.querySelector('.fitness-player video');
    video.addEventListener('ended',async()=>{
      const id=video.dataset.lesson;
      if(!id)return;
      try {
        await update('done/'+id);
        document.querySelector('[data-id="'+id+'"] .mat-card__type').textContent='✓ Пройдено';
      } catch {
        document.querySelector('#fitness-player-title').textContent='Не удалось сохранить прогресс. Проверьте вход в кабинет.';
      }
    });
  }
  window.addEventListener('pageshow',e=>{ if(e.persisted)location.reload(); });
  update().catch(()=>{
    if (account) account.innerHTML='<p>Не удалось открыть демопрофиль. Разрешите хранение данных в браузере и обновите страницу.</p>';
  });
})();
