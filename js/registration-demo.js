class TextInputField extends Component {
  constructor(element, eventName) {
    super(element);
    this.eventName = eventName;
    this.element.addEventListener('input', () => {
      this.trigger(this.eventName, { value: this.value() });
    });
  }

  value() {
    return this.element.value.trim();
  }

  clear() {
    this.element.value = '';
  }
}

class EmailField extends TextInputField {
  constructor(element, errorElement) {
    super(element, 'emailInput');
    this.errorElement = errorElement;
  }

  showError(message) {
    this.errorElement.textContent = message;
  }

  hideError() {
    this.errorElement.textContent = '';
  }
}

class RoleDropdown extends Component {
  constructor(element) {
    super(element);
    this.element.addEventListener('change', () => {
      this.trigger('roleChanged', { role: this.value(), label: this.label() });
    });
  }

  value() {
    return this.element.value;
  }

  label() {
    return this.element.options[this.element.selectedIndex].text;
  }

  reset() {
    this.element.value = '';
  }
}

class PasswordField extends Component {
  constructor(element, toggleButton, hintElement, strengthBar, strengthText) {
    super(element);
    this.toggleButton = toggleButton;
    this.hintElement = hintElement;
    this.strengthBar = strengthBar;
    this.strengthText = strengthText;

    this.element.addEventListener('input', () => {
      this.trigger('passwordInput', { value: this.value() });
    });

    this.toggleButton.addEventListener('click', () => {
      const isHidden = this.element.type === 'password';
      this.element.type = isHidden ? 'text' : 'password';
      this.toggleButton.textContent = isHidden ? 'Скрыть' : 'Показать';
    });
  }

  value() {
    return this.element.value;
  }

  clear() {
    this.element.value = '';
    this.setStrength({ level: '', label: 'не указано' });
  }

  require() {
    this.element.required = true;
  }

  optional() {
    this.element.required = false;
  }

  showHint(message) {
    this.hintElement.textContent = message;
  }

  hideHint() {
    this.hintElement.textContent = '';
  }

  setStrength(strength) {
    this.strengthBar.className = 'strength-bar';
    if (strength.level) {
      this.strengthBar.classList.add(strength.level);
    }
    this.strengthText.textContent = `Сложность: ${strength.label}`;
  }
}

class PermissionCheckbox extends Component {
  constructor(element, permissionName, label) {
    super(element);
    this.permissionName = permissionName;
    this.label = label;
    this.element.addEventListener('change', () => {
      this.trigger('permissionChanged', {
        name: this.permissionName,
        label: this.label,
        checked: this.element.checked
      });
    });
  }

  check() {
    this.element.checked = true;
  }

  uncheck() {
    this.element.checked = false;
  }

  isChecked() {
    return this.element.checked;
  }

  enable() {
    super.enable();
  }

  disable() {
    super.disable();
  }
}

class PermissionGroup extends Component {
  constructor(permissions) {
    super(null);
    this.permissions = permissions;
  }

  setMediator(mediator) {
    this.mediator = mediator;
    this.permissions.forEach(permission => permission.setMediator(mediator));
  }

  all() {
    return this.permissions;
  }

  get(name) {
    return this.permissions.find(permission => permission.permissionName === name);
  }

  enableOnly(names) {
    this.permissions.forEach(permission => {
      const allowed = names.includes(permission.permissionName);
      if (allowed) {
        permission.enable();
        if (permission.permissionName === 'read') permission.check();
      } else {
        permission.uncheck();
        permission.disable();
      }
    });
  }

  reset() {
    this.permissions.forEach(permission => {
      permission.uncheck();
      permission.enable();
    });
  }
}

class TwoFactorCheckbox extends Component {
  constructor(element) {
    super(element);
    this.element.addEventListener('change', () => {
      this.trigger('twoFactorChanged', { checked: this.isChecked() });
    });
  }

  isChecked() {
    return this.element.checked;
  }

  check() {
    this.element.checked = true;
  }

  uncheck() {
    this.element.checked = false;
  }
}

class PhoneField extends TextInputField {
  constructor(wrapper, input, errorElement) {
    super(input, 'phoneInput');
    this.wrapper = wrapper;
    this.errorElement = errorElement;
  }

  show() {
    this.wrapper.classList.add('visible');
    this.element.required = true;
  }

  hide() {
    this.wrapper.classList.remove('visible');
    this.element.required = false;
    this.clear();
    this.hideError();
  }

  showError(message) {
    this.errorElement.textContent = message;
  }

  hideError() {
    this.errorElement.textContent = '';
  }

  isVisible() {
    return this.wrapper.classList.contains('visible');
  }
}

class SubmitButton extends Component {
  constructor(element, statusElement) {
    super(element);
    this.statusElement = statusElement;
  }

  setEnabled(enabled, message) {
    this.element.disabled = !enabled;
    this.statusElement.textContent = message;
  }
}

class EventLogger extends Component {
  constructor(logElement, countElement) {
    super(logElement);
    this.countElement = countElement;
    this.count = 0;
  }

  log(source, affected, type, directMessage = '') {
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    const time = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    const target = Array.isArray(affected) ? affected.join(', ') : affected;
    const message = directMessage || `${source} → Mediator → [${target}]`;
    entry.innerHTML = `<span class="time">[${time}]</span> ${message}`;
    this.element.appendChild(entry);
    this.count += 1;
    this.countElement.textContent = String(this.count);
    this.element.scrollTop = this.element.scrollHeight;
  }

  clear() {
    this.element.innerHTML = '';
    this.count = 0;
    this.countElement.textContent = '0';
  }
}

class RegistrationDialogMediator extends IMediator {
  constructor() {
    super();
    this.components = {};
  }

  register(name, component) {
    this.components[name] = component;
    component.setMediator(this);
  }

  notify(sender, event, data = {}) {
    if (event === 'roleChanged') {
      this.handleRoleChange(data.role);
      this.log(sender.name, ['PasswordField', 'PermissionGroup', 'SubmitButton'], 'role');
    }

    if (event === 'permissionChanged') {
      this.handlePermissionChange(data);
      this.log(sender.name, ['PermissionGroup', 'SubmitButton'], 'checkbox');
    }

    if (event === 'twoFactorChanged') {
      data.checked ? this.components.phone.show() : this.components.phone.hide();
      this.validateForm();
      this.log(sender.name, ['PhoneField', 'SubmitButton'], 'checkbox');
    }

    if (event === 'emailInput') {
      this.validateEmail();
      this.validateForm();
      this.log(sender.name, ['EmailError', 'SubmitButton'], 'validation');
    }

    if (event === 'passwordInput') {
      this.components.password.setStrength(this.calculateStrength(data.value));
      this.validateForm();
      this.log(sender.name, ['StrengthIndicator', 'SubmitButton'], 'validation');
    }

    if (event === 'phoneInput') {
      this.validatePhone();
      this.validateForm();
      this.log(sender.name, ['PhoneError', 'SubmitButton'], 'validation');
    }

    if (event === 'usernameInput') {
      this.validateForm();
      this.log(sender.name, ['SubmitButton'], 'submit');
    }
  }

  handleRoleChange(role) {
    const { password, permissions } = this.components;
    password.hideHint();
    password.enable();
    password.require();

    if (role === 'guest') {
      password.disable();
      password.optional();
      password.clear();
      password.showHint('Гостям не нужен пароль');
      permissions.all().forEach(permission => {
        permission.uncheck();
        permission.disable();
      });
    } else if (role === 'admin') {
      permissions.all().forEach(permission => {
        permission.enable();
        permission.check();
      });
    } else if (role === 'moderator') {
      permissions.enableOnly(['read', 'write']);
    } else if (role === 'user') {
      permissions.enableOnly(['read']);
    } else {
      password.optional();
      permissions.reset();
    }

    this.validateForm();
  }

  handlePermissionChange(data) {
    if (data.name === 'users' && data.checked) {
      const deletePermission = this.components.permissions.get('delete');
      deletePermission.enable();
      deletePermission.check();
      this.log('PermissionCheckbox', ['Удаление'], 'checkbox');
    }
    this.validateForm();
  }

  calculateStrength(value) {
    if (!value) return { level: '', label: 'не указано' };
    const hasLetters = /[a-zа-я]/i.test(value);
    const hasDigits = /\d/.test(value);
    const hasSymbols = /[^a-zа-я0-9]/i.test(value);
    if (value.length >= 10 && hasLetters && hasDigits && hasSymbols) {
      return { level: 'strong', label: 'strong' };
    }
    if (value.length >= 7 && hasLetters && hasDigits) {
      return { level: 'medium', label: 'medium' };
    }
    return { level: 'weak', label: 'weak' };
  }

  isEmailValid() {
    const value = this.components.email.value();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  validateEmail() {
    const value = this.components.email.value();
    if (!value || this.isEmailValid()) {
      this.components.email.hideError();
      return true;
    }
    this.components.email.showError('Введите корректный email');
    return false;
  }

  validatePhone() {
    const phone = this.components.phone;
    if (!phone.isVisible()) {
      phone.hideError();
      return true;
    }
    const valid = /^\+?\d[\d\s()-]{8,}$/.test(phone.value());
    valid ? phone.hideError() : phone.showError('Введите номер телефона');
    return valid;
  }

  validateForm() {
    const { username, email, password, role, phone, submit } = this.components;
    const roleValue = role.value();
    const passwordRequired = roleValue !== 'guest';
    const valid = Boolean(username.value())
      && this.isEmailValid()
      && Boolean(roleValue)
      && (!passwordRequired || Boolean(password.value()))
      && this.validatePhone();
    submit.setEnabled(valid, valid ? 'Форма готова к отправке' : 'Заполните обязательные поля');
    this.log('Mediator', ['SubmitButton'], 'submit');
    return valid;
  }

  log(source, affected, type) {
    this.components.logger.log(source, affected, type);
  }

  reset() {
    this.components.logger.clear();
    this.components.username.clear();
    this.components.email.clear();
    this.components.email.hideError();
    this.components.password.clear();
    this.components.password.enable();
    this.components.password.optional();
    this.components.password.hideHint();
    this.components.role.reset();
    this.components.permissions.reset();
    this.components.twoFactor.uncheck();
    this.components.phone.hide();
    this.components.submit.setEnabled(false, 'Заполните обязательные поля');
  }
}

class DirectDependencyController {
  constructor(components) {
    this.components = components;
  }

  reset() {
    this.components.logger.clear();
    this.components.username.clear();
    this.components.email.clear();
    this.components.email.hideError();
    this.components.password.clear();
    this.components.password.enable();
    this.components.password.optional();
    this.components.password.hideHint();
    this.components.role.reset();
    this.components.permissions.reset();
    this.components.twoFactor.uncheck();
    this.components.phone.hide();
    this.components.submit.setEnabled(false, 'Заполните обязательные поля');
    this.directLog('Режим', ['Все компоненты'], 'submit');
  }

  onRoleChanged() {
    const c = this.components;
    const role = c.role.value();
    c.password.hideHint();
    c.password.enable();
    c.password.require();

    if (role === 'guest') {
      c.password.disable();
      c.password.optional();
      c.password.clear();
      c.password.showHint('Гостям не нужен пароль');
      c.permissions.all().forEach(permission => {
        permission.uncheck();
        permission.disable();
      });
    } else if (role === 'admin') {
      c.permissions.all().forEach(permission => {
        permission.enable();
        permission.check();
      });
    } else if (role === 'moderator') {
      c.permissions.enableOnly(['read', 'write']);
    } else if (role === 'user') {
      c.permissions.enableOnly(['read']);
    } else {
      c.password.optional();
      c.permissions.reset();
    }

    this.validateAll();
    this.directLog('RoleDropdown', ['PasswordField', 'PermissionCheckbox', 'SubmitButton'], 'role');
  }

  onPermissionChanged(data) {
    if (data.name === 'users' && data.checked) {
      this.components.permissions.get('delete').enable();
      this.components.permissions.get('delete').check();
    }
    this.validateAll();
    this.directLog('PermissionCheckbox', ['PermissionCheckbox', 'SubmitButton'], 'checkbox');
  }

  onTwoFactorChanged() {
    const c = this.components;
    c.twoFactor.isChecked() ? c.phone.show() : c.phone.hide();
    this.validateAll();
    this.directLog('TwoFactorCheckbox', ['PhoneField', 'SubmitButton'], 'checkbox');
  }

  onEmailInput() {
    const c = this.components;
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.value());
    if (!c.email.value() || emailValid) c.email.hideError();
    else c.email.showError('Введите корректный email');
    this.validateAll();
    this.directLog('EmailField', ['EmailError', 'SubmitButton'], 'validation');
  }

  onPasswordInput() {
    const c = this.components;
    c.password.setStrength(this.calculateStrength(c.password.value()));
    this.validateAll();
    this.directLog('PasswordField', ['StrengthIndicator', 'SubmitButton'], 'validation');
  }

  onPhoneInput() {
    this.validateAll();
    this.directLog('PhoneField', ['PhoneError', 'SubmitButton'], 'validation');
  }

  onUsernameInput() {
    this.validateAll();
    this.directLog('TextInputField', ['SubmitButton'], 'submit');
  }

  calculateStrength(value) {
    if (!value) return { level: '', label: 'не указано' };
    const hasLetters = /[a-zа-я]/i.test(value);
    const hasDigits = /\d/.test(value);
    const hasSymbols = /[^a-zа-я0-9]/i.test(value);
    if (value.length >= 10 && hasLetters && hasDigits && hasSymbols) return { level: 'strong', label: 'strong' };
    if (value.length >= 7 && hasLetters && hasDigits) return { level: 'medium', label: 'medium' };
    return { level: 'weak', label: 'weak' };
  }

  validateAll() {
    const c = this.components;
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.value());
    let phoneValid = true;
    if (c.phone.isVisible()) {
      phoneValid = /^\+?\d[\d\s()-]{8,}$/.test(c.phone.value());
      phoneValid ? c.phone.hideError() : c.phone.showError('Введите номер телефона');
    }
    const passwordRequired = c.role.value() !== 'guest';
    const valid = Boolean(c.username.value())
      && emailValid
      && Boolean(c.role.value())
      && (!passwordRequired || Boolean(c.password.value()))
      && phoneValid;
    c.submit.setEnabled(valid, valid ? 'Форма готова к отправке' : 'Заполните обязательные поля');
  }

  directLog(source, affected, type) {
    this.components.logger.log(
      source,
      affected,
      type,
      `${source} → Прямые зависимости — компоненты знают друг о друга → [${affected.join(', ')}]`
    );
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('registrationForm')) return;

  const permissionComponents = [
    new PermissionCheckbox(document.getElementById('permRead'), 'read', 'Чтение'),
    new PermissionCheckbox(document.getElementById('permWrite'), 'write', 'Запись'),
    new PermissionCheckbox(document.getElementById('permDelete'), 'delete', 'Удаление'),
    new PermissionCheckbox(document.getElementById('permUsers'), 'users', 'Управление пользователями')
  ];

  const components = {
    username: new TextInputField(document.getElementById('username'), 'usernameInput'),
    email: new EmailField(document.getElementById('email'), document.getElementById('emailError')),
    password: new PasswordField(
      document.getElementById('password'),
      document.getElementById('passwordToggle'),
      document.getElementById('passwordHint'),
      document.getElementById('strengthBar'),
      document.getElementById('strengthText')
    ),
    role: new RoleDropdown(document.getElementById('role')),
    permissions: new PermissionGroup(permissionComponents),
    twoFactor: new TwoFactorCheckbox(document.getElementById('twoFactor')),
    phone: new PhoneField(
      document.getElementById('phoneFieldWrap'),
      document.getElementById('phone'),
      document.getElementById('phoneError')
    ),
    submit: new SubmitButton(document.getElementById('submitButton'), document.getElementById('submitStatus')),
    logger: new EventLogger(document.getElementById('eventLog'), document.getElementById('logCount'))
  };

  const mediator = new RegistrationDialogMediator();
  Object.entries(components).forEach(([name, component]) => mediator.register(name, component));

  const directController = new DirectDependencyController(components);
  const modeToggle = document.getElementById('modeToggle');
  const warningBanner = document.getElementById('warningBanner');
  const clearLog = document.getElementById('clearLog');
  const form = document.getElementById('registrationForm');
  let mediatorMode = true;

  const setMode = isMediatorMode => {
    mediatorMode = isMediatorMode;
    warningBanner.classList.toggle('visible', !mediatorMode);
    modeToggle.textContent = `Режим: ${mediatorMode ? 'С медиатором' : 'Без медиатора'}`;
    Object.values(components).forEach(component => component.setMediator(mediatorMode ? mediator : null));
    components.permissions.setMediator(mediatorMode ? mediator : null);
    mediatorMode ? mediator.reset() : directController.reset();
  };

  components.role.element.addEventListener('change', () => {
    if (!mediatorMode) directController.onRoleChanged();
  });
  components.username.element.addEventListener('input', () => {
    if (!mediatorMode) directController.onUsernameInput();
  });
  components.email.element.addEventListener('input', () => {
    if (!mediatorMode) directController.onEmailInput();
  });
  components.password.element.addEventListener('input', () => {
    if (!mediatorMode) directController.onPasswordInput();
  });
  permissionComponents.forEach(permission => {
    permission.element.addEventListener('change', () => {
      if (!mediatorMode) {
        directController.onPermissionChanged({
          name: permission.permissionName,
          checked: permission.isChecked()
        });
      }
    });
  });
  components.twoFactor.element.addEventListener('change', () => {
    if (!mediatorMode) directController.onTwoFactorChanged();
  });
  components.phone.element.addEventListener('input', () => {
    if (!mediatorMode) directController.onPhoneInput();
  });

  modeToggle.addEventListener('click', () => setMode(!mediatorMode));
  clearLog.addEventListener('click', () => components.logger.clear());

  form.addEventListener('submit', event => {
    event.preventDefault();
    components.logger.log(
      'SubmitButton',
      ['RegistrationDialog'],
      'submit',
      mediatorMode
        ? 'SubmitButton → Mediator → [RegistrationDialog]'
        : 'SubmitButton → Прямые зависимости — компоненты знают друг о друга → [RegistrationDialog]'
    );
    components.submit.statusElement.textContent = 'Данные готовы: регистрация смоделирована';
  });

  setMode(true);
});
