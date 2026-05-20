class IMediator {
  notify(sender, event, data) {
    throw new Error('Метод notify должен быть реализован');
  }
}

class Component {
  constructor(element, mediator = null) {
    this.element = element;
    this.mediator = mediator;
    this.name = this.constructor.name;
  }

  setMediator(mediator) {
    this.mediator = mediator;
  }

  trigger(eventName, data = {}) {
    if (this.mediator) {
      this.mediator.notify(this, eventName, data);
    }
  }

  enable() {
    if (this.element) this.element.disabled = false;
    this.setDisabledClass(false);
  }

  disable() {
    if (this.element) this.element.disabled = true;
    this.setDisabledClass(true);
  }

  setDisabledClass(disabled) {
    if (!this.element) return;
    const row = this.element.closest('.checkbox-row');
    if (row) row.classList.toggle('disabled', disabled);
  }
}
