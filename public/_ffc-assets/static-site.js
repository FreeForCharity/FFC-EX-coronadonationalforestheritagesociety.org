/* Replaces what the WordPress server did for these pages: receive the contact
   form, answer the header search, and resolve old ?page_id links. */
;(function () {
  // The charity's address for messages sent from the contact form.
  var TO = 'info@coronadonationalforestheritagesociety.org'

  // Where the site starts: the domain root, or /<repo>/ on github.io.
  var BASE = new URL('../', document.currentScript.src).pathname
  var DONATE = BASE + 'donate-or-volunteer/'

  if (location.pathname === BASE && /[?&](page_id|p)=149(&|$)/.test(location.search)) {
    location.replace(DONATE)
    return
  }

  // Divi's click targets are written from the domain root.
  ;(window.et_link_options_data || []).forEach(function (link) {
    if (/^\/(?!\/)/.test(link.url)) link.url = BASE + link.url.slice(1)
  })

  function setUpForm(form) {
    var field = function (name) {
      return form.elements[name]
    }
    var value = function (name) {
      return field(name) ? field(name).value.trim() : ''
    }
    var message = field('textarea-1')
    var counter = form.querySelector('[data-limit]')
    if (message && counter) {
      var count = function () {
        counter.textContent = message.value.length + ' / ' + counter.getAttribute('data-limit')
      }
      message.addEventListener('input', count)
      count()
    }

    function note(text, isError) {
      var box = form.querySelector('.ffc-form-note')
      if (!box) {
        box = document.createElement('p')
        box.className = 'ffc-form-note'
        box.setAttribute('role', 'status')
        box.style.cssText = 'padding:14px 0 0;font-weight:600;overflow-wrap:anywhere'
        form.appendChild(box)
      }
      box.style.color = isError ? '#b3261e' : ''
      box.textContent = text
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault()
      if (!value('name-1')) {
        note('Please fill in your name.', true)
        field('name-1').focus()
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value('email-1'))) {
        note('Please check the email address.', true)
        field('email-1').focus()
        return
      }
      var lines = [
        value('textarea-1'),
        '',
        'Name: ' + value('name-1'),
        'Email: ' + value('email-1'),
        'Phone: ' + (value('phone-1') || 'not given'),
      ]
      location.href =
        'mailto:' +
        TO +
        '?subject=' +
        encodeURIComponent('Website message from ' + value('name-1')) +
        '&body=' +
        encodeURIComponent(lines.join('\r\n'))
      note(
        'Your email app should open with this message ready. Press send there to finish. ' +
          'If nothing opens, please write to ' +
          TO +
          '.'
      )
    })
  }

  var PAGES = [BASE, DONATE]

  function pageHas(path, term) {
    return fetch(path)
      .then(function (r) {
        return r.text()
      })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html')
        doc.querySelectorAll('script,style,form').forEach(function (el) {
          el.remove()
        })
        var text = doc.body.textContent.replace(/\s+/g, ' ').toLowerCase()
        return text.indexOf(term.toLowerCase()) !== -1
      })
      .catch(function () {
        return false
      })
  }

  // Select the words on the page and scroll to them, from the top down.
  function show(term) {
    if (!window.find) return
    window.getSelection().removeAllRanges()
    window.find(term, false, false, true)
  }

  function setUpSearch(form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault()
      var box = form.querySelector('input[name="s"]')
      var term = box.value.trim()
      if (!term) return
      Promise.all(
        PAGES.map(function (path) {
          return pageHas(path, term)
        })
      ).then(function (found) {
        var here = PAGES.indexOf(location.pathname)
        var hit = found[here] ? here : found.indexOf(true)
        if (hit === -1) {
          box.value = ''
          box.placeholder = 'Nothing found for "' + term + '"'
          return
        }
        if (hit === here) {
          box.blur()
          show(term)
        } else {
          location.href = PAGES[hit] + '?find=' + encodeURIComponent(term)
        }
      })
    })
  }

  document.querySelectorAll('form#forminator-module-107').forEach(setUpForm)
  document.querySelectorAll('form.et-search-form').forEach(setUpSearch)

  var wanted = new URLSearchParams(location.search).get('find')
  if (wanted) window.addEventListener('load', show.bind(null, wanted))
})()
