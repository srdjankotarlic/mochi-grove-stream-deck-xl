/* Mochi Grove web preview. All readings are samples. */
(() => {
  'use strict'
  const {controls, profiles} = groveCatalog
  const titles = {all:'All', mac:'Mac', obs:'OBS Studio', apps:'Apps', codex:'Codex', claude:'Claude'}
  const looks = ['Grove', 'Moss', 'Wild', 'Neon']
  const $ = id => document.getElementById(id)
  function element(tag, text, cls) {
    const el = document.createElement(tag)
    if (text) el.textContent = text
    if (cls) el.className = cls
    return el
  }
  function art(i, look) {
    const el = element('span', '', 'art')
    el.setAttribute('aria-hidden','true')
    if (look) el.dataset.look = look
    el.style.setProperty('--x', i % 20)
    el.style.setProperty('--y', Math.floor(i / 20))
    return el
  }
  const all = controls.map((_, i) => i)
  const samples = [29, 60, 78, 27, 26, 91, 9, 123, 72, 309]
  const featured = [...new Set([3, 119, 54, 87, 114, 18, 143, 151, 182, 231, 300, 356, 344, 323, 25, 45, 13, 28, 30, 52, 136, 137, 23, 62, 22, 76, 81, 73, 100, 102, 189, 200, 218, 277, 317, 305, 332, 342, ...samples, ...all])]
  const cards = $('cards'), groups = $('groups'), modal = $('key')
  const batch = 48
  let collection = 'all', limit = batch, matches = []
  const initialSize = () => ['all','apps'].includes(collection)?batch:controls.length
  const normalize = x => x.toLowerCase().replace(/[‑–−]/g, '-').replace(/[-_./]/g,' ').trim()
  const slug = s => normalize(s).replace(/[^a-z0-9]+/g, '-')
  const words = controls.map(c => normalize([c.name,c.label,c.group,titles[c.cat],c.tip,c.variant?'preset':''].join(' ')))
  function card(i, mini) {
    const c = controls[i], a = element('a')
    a.href = '#key/'+c.id
    a.title = c.name
    a.setAttribute('aria-label', c.name.startsWith(titles[c.cat]+' · ')?c.name:titles[c.cat]+' · '+c.name)
    a.append(art(i))
    if (!mini) {
      const bits = c.name.split(' · ')
      const hint = bits.length>1 ? bits.shift() : titles[c.cat]
      a.append(element('span',bits.join(' · '),'caption'),element('span',hint+(c.variant?' · preset':''),'hint'))
    }
    return a
  }
  $('ribbon').replaceChildren(...samples.map(i=>card(i,true)))
  // The same keys can be inspected from the task examples and the style comparison.
  const tasks = [
    [[3,0],[3,5],[3,13],[3,12],[3,18],[3,21],[4,1],[4,12]],
    [[2,0],[2,1],[2,15],[2,25],[5,2],[5,3],[5,16],[4,30]],
    [[6,0],[7,4],[7,13],[7,17],[8,3],[8,12],[8,23],[10,2]],
    [[11,1],[11,4],[11,7],[11,9],[12,1],[12,6],[12,20],[13,16]]
  ]
  document.querySelectorAll('.samples').forEach((section,j)=>{
    section.setAttribute('role','group')
    section.dataset.look='grove'
    section.replaceChildren(...tasks[j].map(([page,slot])=>card(profiles[0].pages[page-1].cells[slot],true)))
  })
  document.querySelectorAll('.tiles').forEach((row,j)=>{
    row.setAttribute('role','group')
    for(const [i,tile] of [...row.children].entries()){
      const a=element('a')
      a.href='#key/'+controls[i].id
      a.setAttribute('aria-label',looks[j]+' · '+controls[i].name)
      a.title=controls[i].name
      tile.replaceWith(a)
      a.append(tile)
    }
  })
  function fromCollection(i) { return collection==='all' || controls[i].cat===collection }
  function draw() {
    const query = normalize($('query').value).split(/\s+/)
    const group = $('filter').value
    const order = collection==='all' && !group && !query[0] ? featured : all
    matches = order.filter(i=>fromCollection(i) && (!group || group === controls[i].cat+'/'+slug(controls[i].group)) && query.every(term=>words[i].includes(term)))
    const total = matches.length, n = Math.min(limit,total)
    cards.replaceChildren(...matches.slice(0,n).map(i=>card(i,false)))
    if (!total) cards.append(element('p','No matching keys. Try a shorter search or reset the filters.','empty'))
    $('total').textContent = `Showing ${n} of ${total} ${total===1?'key':'keys'}`
    $('more').hidden = total-n <= batch
    $('allTop').hidden = $('all').hidden = n===total
    $('allTop').textContent = 'Show all '+total
    $('all').textContent = 'Show all '+total
    $('collapse').hidden = n<=batch || !['all','apps'].includes(collection)
    $('reset').hidden = !(collection!=='all' || group || $('query').value)
  }
  function setCollection(value, subgroup = '', reset = true) {
    collection = Object.hasOwn(titles,value) ? value : 'all'
    limit = initialSize()
    if (reset) $('query').value = ''
    for (const b of groups.children) b.setAttribute('aria-pressed', String(b.dataset.cat===collection))
    const filter = $('filter')
    $('filter-title').textContent = collection==='apps'?'Application':collection==='all'?'Task or app':'Task'
    filter.replaceChildren(new Option(collection==='apps'?'All apps':collection==='all'?'All tasks and apps':'All tasks',''))
    const subsets = new Map()
    for (const i of all.filter(fromCollection)) {
      const c = controls[i], id = c.cat+'/'+slug(c.group)
      if (!subsets.has(id)) subsets.set(id,{label:(collection==='all'?titles[c.cat]+' · ':'')+c.group,count:0})
      subsets.get(id).count++
    }
    for(const [id,op] of [...subsets].sort((a,b)=>a[1].label.localeCompare(b[1].label,'en'))) {
      filter.add(new Option(op.label+' ('+op.count+')',id))
    }
    if (subsets.has(collection+'/'+subgroup)) filter.value = collection+'/'+subgroup
    draw()
  }
  function rememberFilter() {
    const selected = $('filter').value || (collection==='all' ? '' : collection)
    history.replaceState(null,'','#catalog'+(selected?'/'+selected:''))
  }
  for (const [id,title] of Object.entries(titles)) {
    const n = controls.filter(c=>id==='all' || c.cat===id).length
    const b = element('button', title+' ')
    b.append(element('span',String(n)))
    b.dataset.cat = id
    b.onclick = () => {setCollection(id); rememberFilter()}
    groups.append(b)
  }
  $('query').oninput = () => {limit=initialSize(); draw()}
  $('filter').onchange = () => {limit=initialSize(); draw(); rememberFilter()}
  $('artwork').onchange = () => {cards.dataset.look=$('artwork').value.toLowerCase()}
  $('reset').onclick = () => {setCollection('all'); rememberFilter(); $('query').focus({preventScroll:true})}
  function reveal(n) {
    const first = Math.min(limit,matches.length)
    limit=n
    draw()
    cards.children[first]?.focus({preventScroll:true})
  }
  $('more').onclick = () => reveal(limit+batch)
  $('all').onclick = () => reveal(matches.length)
  $('allTop').onclick = () => {limit=matches.length; draw(); cards.children[0]?.focus({preventScroll:true})}
  $('collapse').onclick = () => {limit=initialSize(); draw(); $('catalog').scrollIntoView()}
  setCollection('all')

  // Each preview uses the placements and navigation of its corresponding XL profile.
  const grid = $('keys'), profile = $('profile'), page = $('page')
  const locations = controls.map(()=>[])
  profiles.forEach((p,a) => {
    profile.add(new Option(p.name,String(a)))
    p.pages.forEach((d,b) => d.cells.forEach((i,j) => {
      if(i>=0) locations[i].push({a,b,j})
    }))
  })
  function deck(a=0,b=0,j=-1) {
    const p = profiles[a] || profiles[0]
    profile.value = String(profiles.indexOf(p))
    const d = p.pages[b] || p.pages[0]
    b = p.pages.indexOf(d)
    page.replaceChildren(...p.pages.map((q,i)=>new Option(`${i+1}/${p.pages.length} · ${q.name}`,String(i))))
    page.value = String(b)
    $('prev').disabled = b===0
    $('next').disabled = b===p.pages.length-1
    const look = ['wild','neon'].includes(p.look)?'layout-'+p.look:p.look
    grid.dataset.look = look
    grid.setAttribute('aria-label',p.name+' · '+d.name)
    grid.replaceChildren(...d.cells.map((i,k) => {
      if (i===-3) return element('span','','blank')
      const btn = element('button')
      btn.type = 'button'
      if (i<0) {
        btn.textContent = i===-1?'←':'→'
        btn.setAttribute('aria-label',i===-1?'Previous page':'Next page')
        btn.onclick = () => turn(i===-1?-1:1)
      } else {
        const c = controls[i]
        btn.append(art(i))
        btn.setAttribute('aria-label',c.name)
        btn.title = c.name
        btn.onclick = () => {
          for (const node of grid.children) if (node.hasAttribute('aria-pressed')) node.setAttribute('aria-pressed','false')
          btn.setAttribute('aria-pressed','true')
          $('zoom').replaceChildren(art(i,look))
          $('name').textContent = c.name
          $('tip').textContent = c.tip
          $('inspect').href = '#key/'+c.id
          $('inspect').textContent = 'Compare four styles · Row '+(1+Math.floor(k/8))+', key '+(k%8+1)
        }
      }
      return btn
    }))
    if (!(d.cells[j]>=0)) j = d.cells.includes(26) ? d.cells.indexOf(26) : d.cells.findIndex(i=>i>=0)
    grid.children[j].click()
  }
  function go(a,b) {
    deck(a,b)
    history.replaceState(null,'',`#preview/${a+1}/${b+1}`)
  }
  function turn(step) {
    const a = +profile.value,b = +page.value + step
    if (profiles[a].pages[b]) go(a,b)
  }
  profile.onchange = () => go(+profile.value,0)
  page.onchange = () => go(+profile.value,+page.value)
  $('prev').onclick = () => turn(-1)
  $('next').onclick = () => turn(1)
  deck()

  let backTo = '#catalog', opener
  function openKey(i) {
    const c = controls[i]
    $('category').textContent = [titles[c.cat],c.group,c.variant?'Preset':''].filter(Boolean).join(' · ')
    $('heading').textContent = c.name
    $('explain').textContent = c.tip
    $('looks').replaceChildren(...looks.map(look=>{
      const fig = element('figure')
      fig.append(art(i,look.toLowerCase()),element('figcaption',look))
      return fig
    }))
    $('locations').replaceChildren(...locations[i].map(({a,b,j})=>{
      const link = element('a')
      link.href=`#preview/${a+1}/${b+1}/${j+1}`
      link.append(element('span',profiles[a].name),element('span',`Page ${b+1} · Row ${1+Math.floor(j/8)} · Key ${1+j%8} →`))
      return link
    }))
    modal.showModal()
    modal.scrollTop = 0
  }
  function dismiss() {
    modal.close()
    history.replaceState(null,'',backTo)
    if(opener?.isConnected) opener.focus({preventScroll:true})
    else $('catalog').scrollIntoView()
    opener = null
  }
  $('close').onclick = dismiss
  modal.oncancel = e=>{e.preventDefault(); dismiss()}
  modal.onclick = e=>{
    if(e.target!==modal) return
    const r=modal.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dismiss()
  }
  function route() {
    const [dest,x,y,z] = location.hash.slice(1).split('/')
    if (dest==='key') {
      const i=controls.findIndex(c=>c.id===x)
      if (i>=0) {openKey(i);return}
    }
    if (modal.open) {
      modal.close()
      if (opener && location.hash===backTo) {
        opener.focus({preventScroll:true})
        opener=null
        return
      }
    }
    if (dest==='preview') {
      if(x) deck(Number(x)-1,Number(y)-1,Number(z)-1)
      $('preview').scrollIntoView()
    } else if (dest==='catalog' || dest==='key') {
      setCollection(x,y)
      $('catalog').scrollIntoView()
    } else if (dest) {
      document.getElementById(dest)?.scrollIntoView()
    }
  }
  document.addEventListener('click',e=>{
    const link = e.target.closest('a[href^="#"]')
    if (!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented) return
    if (link.closest('dialog')) opener=null
    if (link.hash.startsWith('#key/')) {
      opener=link
      backTo=location.hash||'#home'
    }
    if (link.hash===location.hash) {e.preventDefault(); route()}
  })
  window.addEventListener('hashchange',route)
  if(location.hash) route()
})()
