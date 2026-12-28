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
  function render() {
    const {active, registered, order, done} = state;
    const buying = location.hash === '#buy' && !order;
    const button = (action, label) => '<button class="btn btn--sm" data-action="'+action+'">'+label+' →</button>';
    const link = (url, label) => '<a class="btn btn--sm" href="'+url+'">'+label+' →</a>';
    document.querySelector('.exit').hidden = !active;
    const intro = '<h2>'+product+'</h2><p>4 программы · 14 тренировок</p>';
    let content;
    if (!active) {
      content = '<small>'+(buying?'Оформление покупки':'Вход и регистрация')+'</small>' +
        (buying ? intro : '<h2>Ваши материалы и прогресс</h2>')+
        '<p>'+(registered?'Войдите в сохранённый демопрофиль.':'Создайте демопрофиль без ввода личных данных. В нём сохранятся покупки и пройденные занятия.')+'</p>'+
        (registered?button('login','Войти'):button('register','Зарегистрироваться'));
    } else if (buying) {
      content = '<small>Оформление покупки</small>'+intro+
        '<p>После подтверждения все четыре программы появятся в разделе «Мои материалы».</p><p><strong>Тестовая оплата · К списанию 0 ₽</strong></p>'+
        button('buy','Подтвердить тестовую покупку')+'<a class="cancel" href="#materials">Отменить</a>';
    } else {
      content = '<small>Мои материалы</small>'+intro+
        (order ? '<p>'+(local?'Доступ открыт':'Демопрогресс')+' · Пройдено '+done.length+' из 14</p><progress aria-label="Прогресс тренировок" value="'+done.length+'" max="14"></progress>'+
          link('fitness.html#library', !local?'Посмотреть программу':done.length?'К тренировкам':'Начать занятия') :
          '<p>Три пробные тренировки доступны бесплатно. Купите доступ, чтобы открыть остальные занятия.</p>'+link('#buy','Купить доступ')+
          '<a class="cancel" href="fitness.html#programs">Попробовать бесплатно</a>');
    }
    const history = '<section class="operations"><h2>История операций</h2>'+
      (order?'<div><time>'+new Date(order).toLocaleString('ru-RU')+'</time><strong>'+product+'</strong><span>Тестовая покупка · Успешно</span><b>0 ₽</b></div>':'<p>Покупок пока нет</p>')+'</section>';
    account.innerHTML = '<section class="offer"><div>'+content+'</div><img src="assets/img/fitness-portrait.png" alt=""></section>'+
      (active&&!buying?history:'');
  }

  function library() {
    const cta = document.querySelector('[data-purchase]');
    if (!cta || !state.order) return;
    cta.href = 'account.html';
    cta.textContent = 'Мой кабинет →';
    if (!local) {
      document.querySelector('#programs-title').textContent = 'Мои тренировки';
      document.querySelector('.fitness-access .lead').textContent =
        'Демоверсия · Пройдено '+state.done.length+' из 14. Отметьте занятие, чтобы проверить прогресс в кабинете. Платные видео в демоверсии закрыты.';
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
    document.querySelector('#programs-title').textContent = 'Мои тренировки';
    document.querySelector('.fitness-access .lead').textContent = 'Доступ открыт · Пройдено '+state.done.length+' из 14';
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
    state = await request(action);
    if (state.active) {
      document.querySelectorAll('button[data-login]:not(.icon-btn)').forEach(b=>b.textContent='Мой кабинет');
    } else if (account) {
      document.querySelectorAll('button[data-login]:not(.icon-btn)').forEach(b=>b.textContent='Войти');
    }
    if (account) {
      if (action==='buy' || action==='logout') history.replaceState(null,'','account.html');
      render();
    } else library();
  }
  if (account) {
    window.addEventListener('hashchange',()=>{ if(state)render(); });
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
