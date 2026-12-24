(function () {
  'use strict';

  const questions = window.UrlLensQuiz.questions;
  const quiz = document.getElementById('quiz');
  const state = { index: 0, score: 0, answered: false };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderQuestion() {
    const q = questions[state.index];
    quiz.innerHTML = '';

    const card = el('div', 'quiz-card');
    const top = el('div', 'quiz-top');
    top.append(
      el('span', 'progress', 'Question ' + (state.index + 1) + ' of ' + questions.length),
      el('span', 'counter', 'Score ' + state.score)
    );

    const prompt = el('h2', 'quiz-prompt', q.prompt);
    const options = el('div', 'options');

    q.options.forEach((option, index) => {
      const button = el('button', 'option', option);
      button.type = 'button';
      button.dataset.index = String(index);
      button.addEventListener('click', () => choose(button, index));
      options.append(button);
    });

    const feedback = el('div', 'feedback', '');
    feedback.setAttribute('role', 'status');

    const next = el('button', 'primary next', 'Next');
    next.hidden = true;
    next.addEventListener('click', nextQuestion);

    card.append(top, prompt, options, feedback, next);
    quiz.append(card);
  }

  function choose(button, index) {
    if (state.answered) return;
    state.answered = true;

    const q = questions[state.index];
    const correct = index === q.answer;
    if (correct) state.score += 1;

    quiz.querySelectorAll('.option').forEach((option) => {
      option.disabled = true;
      const chosen = Number(option.dataset.index) === q.answer;
      const picked = Number(option.dataset.index) === index;
      option.classList.toggle('correct', chosen);
      option.classList.toggle('incorrect', picked && !correct);
    });

    const feedback = quiz.querySelector('.feedback');
    feedback.className = 'feedback ' + (correct ? 'correct' : 'incorrect');
    feedback.textContent = (correct ? 'Correct. ' : 'Not quite. ') + q.explanation;

    const next = quiz.querySelector('.next');
    next.textContent = state.index === questions.length - 1 ? 'See results' : 'Next';
    next.hidden = false;
  }

  function nextQuestion() {
    if (state.index === questions.length - 1) {
      renderResults();
      return;
    }
    state.index += 1;
    state.answered = false;
    renderQuestion();
  }

  function renderResults() {
    const total = questions.length;
    const percent = Math.round((state.score / total) * 100);
    let message;
    if (percent === 100) message = 'Perfect. You know your red flags.';
    else if (percent >= 70) message = 'Strong. Review the explanations you missed.';
    else if (percent >= 40) message = 'Good start. Go through the explanations and try again.';
    else message = 'Worth another pass. Start with redirects and credential traps.';

    quiz.innerHTML = '';
    const card = el('div', 'quiz-card result-card');
    card.append(
      el('h2', 'quiz-prompt', 'Quiz complete'),
      el('p', 'score-text', state.score + ' / ' + total + ' (' + percent + '%)'),
      el('p', 'result-message', message)
    );
    const retry = el('button', 'primary', 'Try again');
    retry.addEventListener('click', () => {
      state.index = 0;
      state.score = 0;
      state.answered = false;
      renderQuestion();
    });
    card.append(retry);
    quiz.append(card);
  }

  renderQuestion();
})();
