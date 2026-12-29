/* EU AI Act File. Folder tabs and the local thank-you. Sends nothing, stores nothing. */
(function(){
  var d=document,box=d.querySelector('[data-folder]');
  if(box){
    var tabs=[].slice.call(box.querySelectorAll('[role=tab]')),sheets=tabs.map(function(t){return d.getElementById(t.getAttribute('aria-controls'))});
    var show=function(i,move){
      tabs.forEach(function(t,n){var on=n===i;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;sheets[n].hidden=!on;sheets[n].classList.remove('in')});
      if(move){sheets[i].classList.add('in');tabs[i].focus()}
    };
    sheets.forEach(function(s,i){s.setAttribute('role','tabpanel');s.setAttribute('aria-labelledby',tabs[i].id)});
    d.documentElement.classList.add('js');show(0);
    tabs.forEach(function(t,i){
      t.addEventListener('click',function(){show(i,true)});
      t.addEventListener('keydown',function(e){
        var k={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key];
        if(k===undefined)return;e.preventDefault();show((k+tabs.length)%tabs.length,true);
      });
    });
  }
  var menu=d.querySelector('.more');
  if(menu){
    d.addEventListener('keydown',function(e){if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
    d.addEventListener('click',function(e){if(menu.open&&!menu.contains(e.target))menu.open=false});
  }
  var yes=d.getElementById('vote-yes');
  if(yes)yes.addEventListener('click',function(){d.getElementById('vote-note').textContent='Good to hear.'});
})();
