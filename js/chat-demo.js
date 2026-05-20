class ChatUserSelect extends Component {
  constructor(element) {
    super(element);
    this.element.addEventListener('change', () => {
      this.trigger('userChanged', this.currentUser());
    });
  }

  currentUser() {
    const [roleName, roleTitle] = this.element.options[this.element.selectedIndex].text.split(', ');
    return {
      role: this.element.value,
      name: roleName,
      title: roleTitle || 'участник'
    };
  }
}

class ChatRoomSelect extends Component {
  constructor(element) {
    super(element);
    this.element.addEventListener('change', () => {
      this.trigger('roomChanged', { room: this.value() });
    });
  }

  value() {
    return this.element.value;
  }
}

class ChatInput extends Component {
  constructor(element, button) {
    super(element);
    this.button = button;
    this.button.addEventListener('click', () => this.send());
    this.element.addEventListener('keydown', event => {
      if (event.key === 'Enter') this.send();
    });
  }

  value() {
    return this.element.value.trim();
  }

  clear() {
    this.element.value = '';
  }

  send() {
    this.trigger('messageSent', { text: this.value() });
  }
}

class QuietModeToggle extends Component {
  constructor(element) {
    super(element);
    this.element.addEventListener('change', () => {
      this.trigger('quietModeChanged', { enabled: this.enabled() });
    });
  }

  enabled() {
    return this.element.checked;
  }
}

class ChatMessageList extends Component {
  clear() {
    this.element.innerHTML = '';
  }

  addMessage(message) {
    const node = document.createElement('article');
    node.className = `message ${message.role}`;
    node.innerHTML = `<strong>${message.author} · ${message.room}</strong><span>${message.text}</span>`;
    this.element.appendChild(node);
    this.element.scrollTop = this.element.scrollHeight;
  }

  addSystem(text) {
    const node = document.createElement('article');
    node.className = 'message system';
    node.textContent = text;
    this.element.appendChild(node);
    this.element.scrollTop = this.element.scrollHeight;
  }
}

class ChatStatusPanel extends Component {
  constructor(filterStatus, quietStatus, accessStatus, roomBadge) {
    super(null);
    this.filterStatus = filterStatus;
    this.quietStatus = quietStatus;
    this.accessStatus = accessStatus;
    this.roomBadge = roomBadge;
  }

  setQuiet(enabled) {
    this.quietStatus.textContent = `Тихий режим: ${enabled ? 'вкл' : 'выкл'}`;
    this.quietStatus.classList.toggle('active', enabled);
  }

  setRoom(room) {
    this.roomBadge.textContent = room;
  }

  setAccess(user) {
    const elevated = user.role === 'admin' || user.role === 'moderator';
    this.accessStatus.textContent = elevated ? `Права: ${user.title}` : 'Права: обычные';
    this.accessStatus.classList.toggle('active', elevated);
  }

  pulseFilter() {
    this.filterStatus.classList.add('active');
    window.setTimeout(() => this.filterStatus.classList.remove('active'), 500);
  }
}

class ChatLogger extends Component {
  log(source, affected, type = 'submit') {
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    const time = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    entry.innerHTML = `<span class="time">[${time}]</span> ${source} → ChatRoomMediator → [${affected.join(', ')}]`;
    this.element.appendChild(entry);
    this.element.scrollTop = this.element.scrollHeight;
  }

  clear() {
    this.element.innerHTML = '';
  }
}

class ChatRoomMediator extends IMediator {
  constructor() {
    super();
    this.components = {};
    this.quietMode = false;
    this.messages = {
      'Основной чат': [],
      'Поддержка': [],
      'Курсовой проект': []
    };
  }

  register(name, component) {
    this.components[name] = component;
    component.setMediator(this);
  }

  notify(sender, event, data = {}) {
    if (event === 'messageSent') {
      this.sendMessage(data.text);
    }

    if (event === 'roomChanged') {
      this.renderRoom(data.room);
      this.components.status.setRoom(data.room);
      this.components.logger.log(sender.name, ['ChatMessageList', 'RoomBadge'], 'role');
    }

    if (event === 'quietModeChanged') {
      this.quietMode = data.enabled;
      this.components.status.setQuiet(this.quietMode);
      this.components.logger.log(sender.name, ['ChatStatusPanel', 'ChatMessageList'], 'checkbox');
      this.components.messages.addSystem(data.enabled
        ? 'Тихий режим включен: новые сообщения видят только модераторы.'
        : 'Тихий режим выключен: сообщения снова видны всем участникам.');
    }

    if (event === 'userChanged') {
      this.components.status.setAccess(data);
      this.components.logger.log(sender.name, ['AccessStatus'], 'validation');
    }
  }

  sendMessage(text) {
    const { user, room, input, messages, logger, status } = this.components;
    const currentUser = user.currentUser();
    const currentRoom = room.value();

    if (!text) {
      messages.addSystem('Медиатор отклонил пустое сообщение.');
      logger.log('ChatInput', ['ChatMessageList'], 'validation');
      return;
    }

    if (this.quietMode && !['admin', 'moderator'].includes(currentUser.role)) {
      messages.addSystem('Сообщение скрыто: тихий режим разрешает писать только модераторам и администраторам.');
      logger.log('QuietModeToggle', ['ChatInput', 'ChatMessageList'], 'validation');
      input.clear();
      return;
    }

    const filtered = text.replace(/спам/gi, '[скрыто]');
    if (filtered !== text) status.pulseFilter();

    const message = {
      author: currentUser.name,
      role: currentUser.role,
      room: currentRoom,
      text: filtered
    };
    this.messages[currentRoom].push(message);
    messages.addMessage(message);
    input.clear();
    logger.log('ChatInput', ['MessageFilter', 'ChatMessageList', 'ChatLogger'], filtered !== text ? 'validation' : 'submit');
  }

  renderRoom(roomName) {
    const { messages } = this.components;
    messages.clear();
    this.messages[roomName].forEach(message => messages.addMessage(message));
    if (!this.messages[roomName].length) {
      messages.addSystem(`Комната  «${roomName}» пока пустая.`);
    }
  }

  clearRoom() {
    const roomName = this.components.room.value();
    const currentUser = this.components.user.currentUser();
    if (!['admin', 'moderator'].includes(currentUser.role)) {
      this.components.messages.addSystem('Очистка доступна только администратору или модератору.');
      this.components.logger.log('ClearRoomButton', ['AccessStatus', 'ChatMessageList'], 'validation');
      return;
    }
    this.messages[roomName] = [];
    this.renderRoom(roomName);
    this.components.logger.log('ClearRoomButton', ['ChatMessageList', 'ChatLogger'], 'checkbox');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('chat-demo')) return;

  const mediator = new ChatRoomMediator();
  const components = {
    user: new ChatUserSelect(document.getElementById('chatUser')),
    room: new ChatRoomSelect(document.getElementById('chatRoom')),
    input: new ChatInput(document.getElementById('chatInput'), document.getElementById('sendMessage')),
    quiet: new QuietModeToggle(document.getElementById('quietMode')),
    messages: new ChatMessageList(document.getElementById('chatMessages')),
    status: new ChatStatusPanel(
      document.getElementById('filterStatus'),
      document.getElementById('quietStatus'),
      document.getElementById('accessStatus'),
      document.getElementById('chatRoomBadge')
    ),
    logger: new ChatLogger(document.getElementById('chatLog'))
  };

  Object.entries(components).forEach(([name, component]) => mediator.register(name, component));
  document.getElementById('clearRoom').addEventListener('click', () => mediator.clearRoom());
  document.getElementById('clearChatLog').addEventListener('click', () => components.logger.clear());

  components.status.setAccess(components.user.currentUser());
  mediator.renderRoom(components.room.value());
  components.logger.log('Page', ['ChatRoomMediator'], 'submit');
});
