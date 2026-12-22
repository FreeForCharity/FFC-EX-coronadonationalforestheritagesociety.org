/* Replaces what the WordPress server did for these pages: receive the contact
   form, answer the header search, and resolve old ?page_id links. */
;(function () {
  // Where the contact form writes. It is the only shared mailbox the Society or
  // its chapters publish; info@ at the Society's own domain is not confirmed.
  var TO = 'info@browncanyonranch.org'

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

  // Links the form offers before anyone writes, by group and topic.
  var KENTUCKY = 'https://www.kentuckycamp.org/'
  var BROWN = 'https://browncanyonranch.org/'
  var WAYS = [DONATE + '#ways-to-give', 'See the ways to help']
  var HELP = {
    kentucky: {
      donate: [
        'Kentucky Camp takes gifts by card or PayPal online, or by mailed check.',
        [KENTUCKY + 'duesanddonation/duesanddonation.html', 'Donate to Kentucky Camp'],
      ],
      member: [
        'Kentucky Camp explains its membership levels and how to join on one page.',
        [KENTUCKY + 'duesanddonation/duesanddonation.html', 'Join Kentucky Camp'],
      ],
      volunteer: [
        'Kentucky Camp welcomes help on work days and volunteer caretakers.',
        [KENTUCKY + 'caretaking.html', 'Volunteer at Kentucky Camp'],
      ],
      visit: [
        'Kentucky Camp has driving directions on its own site.',
        [KENTUCKY + 'kcmap.html', 'Get directions'],
      ],
    },
    browncanyon: {
      donate: [
        'Brown Canyon Ranch takes gifts by check, mailed to its P.O. Box.',
        [BROWN + 'donate/', 'Donate to Brown Canyon Ranch'],
      ],
      member: [
        'You can join Brown Canyon Ranch online, or by mail with a check.',
        [BROWN + 'join/', 'Join Brown Canyon Ranch'],
      ],
      volunteer: ['Write below to ask when the next Brown Canyon Ranch work day is.'],
      visit: [
        'Brown Canyon Ranch has visitor information on its own site.',
        [BROWN + 'visitors/', 'Plan a visit'],
      ],
    },
    society: {
      donate: ['The Society takes no gifts itself. Its two chapters do, each in its own way.', WAYS],
      member: ['You join through one of our two chapters.', WAYS],
      volunteer: ['Volunteering runs through our two chapters.', WAYS],
      visit: ['Choose Kentucky Camp or Brown Canyon Ranch above for directions and visitor details.'],
    },
  }

  function setUpForm(form) {
    var field = function (name) {
      return form.elements[name]
    }
    var value = function (name) {
      return field(name) ? field(name).value.trim() : ''
    }
    var chosen = function (name) {
      return field(name).options[field(name).selectedIndex].text
    }
    var message = field('textarea-1')
    var counter = form.querySelector('[data-limit]')
    var limit = Number(counter.getAttribute('data-limit'))
    var count = function () {
      counter.textContent = message.value.length + ' / ' + limit
    }
    message.addEventListener('input', count)
    count()

    // The checks and wording of the WordPress form, field by field.
    var CHECKS = {
      group: function (v) {
        return v ? '' : 'Please choose who you want to reach.'
      },
      'name-1': function (v) {
        return v ? '' : 'This field is required. Please input your name.'
      },
      'email-1': function (v) {
        if (!v) return 'This field is required. Please input a valid email.'
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'This is not a valid email.'
      },
      'textarea-1': function (v) {
        return v ? '' : 'Please write your message.'
      },
    }

    function check(name) {
      var input = field(name)
      var problem = CHECKS[name](value(name))
      var box = input.closest('.forminator-field')
      var shown = box.querySelector('.forminator-error-message')
      box.classList.toggle('forminator-has_error', !!problem)
      if (!problem) {
        if (shown) shown.remove()
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
        return true
      }
      if (!shown) {
        shown = document.createElement('span')
        shown.className = 'forminator-error-message'
        shown.id = input.id + '-error'
        box.appendChild(shown)
      }
      shown.textContent = problem
      input.setAttribute('aria-invalid', 'true')
      input.setAttribute('aria-describedby', shown.id)
      return false
    }

    form.querySelectorAll('.forminator-input, .forminator-textarea').forEach(function (input) {
      var box = input.closest('.forminator-field')
      var mark = function (event, name, on) {
        input.addEventListener(event, function () {
          box.classList.toggle(name, on)
        })
      }
      mark('focus', 'forminator-is_active', true)
      mark('blur', 'forminator-is_active', false)
      mark('mouseenter', 'forminator-is_hover', true)
      mark('mouseleave', 'forminator-is_hover', false)
      if (CHECKS[input.name]) {
        input.addEventListener('change', check.bind(null, input.name))
        input.addEventListener('blur', check.bind(null, input.name))
        // Clear a message while typing: clearing it on blur would move the button
        // out from under the click that caused the blur.
        input.addEventListener('input', function () {
          if (box.classList.contains('forminator-has_error')) check(input.name)
        })
      }
    })

    var help = form.querySelector('.ffc-form-help')
    var writing = form.querySelector('.ffc-form-message')

    function line(text, link, main) {
      var p = document.createElement('p')
      p.textContent = text
      help.appendChild(p)
      if (!link) return
      var a = document.createElement('a')
      a.href = link[0]
      a.textContent = link[1]
      if (main) {
        a.className = 'ffc-button'
        p = document.createElement('p')
        help.appendChild(p)
      } else {
        p.appendChild(document.createTextNode(' '))
      }
      p.appendChild(a)
    }

    // Kentucky Camp publishes no shared mailbox, so its questions go to its contacts page.
    function guide() {
      var group = value('group')
      var answer = (HELP[group] || {})[value('topic')]
      help.textContent = ''
      if (answer) line(answer[0], answer[1], true)
      if (group === 'kentucky') {
        line('For a question, email or call one of its officers.', [
          KENTUCKY + 'contacts.html',
          'See Kentucky Camp’s contacts',
        ])
      }
      help.hidden = !help.childNodes.length
      writing.hidden = group === 'kentucky'
    }
    field('group').addEventListener('change', guide)
    field('topic').addEventListener('change', guide)
    guide()

    document.querySelectorAll('[data-ffc-ask]').forEach(function (link) {
      link.addEventListener('click', function () {
        var ask = link.getAttribute('data-ffc-ask').split(' ')
        field('group').value = ask[0]
        field('topic').value = ask[1]
        check('group')
        guide()
      })
    })

    function note(subject, text) {
      var box = form.querySelector('.ffc-form-note')
      if (!box) {
        box = document.createElement('div')
        box.className = 'ffc-form-note'
        box.setAttribute('role', 'status')
        writing.appendChild(box)
      }
      box.textContent =
        'Your email app should open with this message ready. Press send there to finish. ' +
        'If nothing opens, copy the message and send it to ' +
        TO +
        ' yourself.'
      var copy = document.createElement('button')
      copy.type = 'button'
      copy.textContent = 'Copy the message'
      copy.addEventListener('click', function () {
        navigator.clipboard.writeText(subject + '\n\n' + text).then(
          function () {
            copy.textContent = 'Copied'
          },
          function () {
            copy.textContent = 'Copying is blocked in this browser'
          }
        )
      })
      box.appendChild(copy)
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault()
      if (value('group') === 'kentucky') return
      var wrong = Object.keys(CHECKS).filter(function (name) {
        return !check(name)
      })
      if (wrong.length) {
        field(wrong[0]).focus()
        return
      }
      var topic = value('topic') ? chosen('topic') : 'Question'
      var subject = topic + ': website message from ' + value('name-1')
      var text = [
        value('textarea-1'),
        '',
        'For: ' + (value('group') === 'society' ? 'Coronado National Forest Heritage Society' : chosen('group')),
        'Name: ' + value('name-1'),
        'Email: ' + value('email-1'),
        'Phone: ' + (value('phone-1') || 'not given'),
      ].join('\r\n')
      location.href =
        'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text)
      note(subject, text)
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
