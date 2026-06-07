const fs = require('fs');
const path = require('path');

class HistoryManager {
  constructor(dbPath = null) {
    this.historyFile = dbPath || path.join(process.cwd(), '.rpn_history.json');
    this.history = [];
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.historyFile)) {
        const data = fs.readFileSync(this.historyFile, 'utf8');
        const parsed = JSON.parse(data);
        this.history = Array.isArray(parsed) ? parsed : [];
      }
    } catch (err) {
      console.error('加载历史记录失败:', err.message);
      this.history = [];
    }
  }

  _save() {
    try {
      fs.writeFileSync(this.historyFile, JSON.stringify(this.history, null, 2), 'utf8');
    } catch (err) {
      console.error('保存历史记录失败:', err.message);
    }
  }

  add(command, result = null) {
    const entry = {
      id: this.history.length + 1,
      command,
      result,
      timestamp: new Date().toISOString()
    };
    this.history.push(entry);
    this._save();
    return entry;
  }

  get(n) {
    if (n < 1 || n > this.history.length) {
      return null;
    }
    return this.history[n - 1];
  }

  getAll() {
    return [...this.history];
  }

  getLast(n = 10) {
    return this.history.slice(-n);
  }

  getCount() {
    return this.history.length;
  }

  clear() {
    this.history = [];
    this._save();
  }

  search(query) {
    const lowerQuery = query.toLowerCase();
    return this.history.filter(entry => 
      entry.command.toLowerCase().includes(lowerQuery)
    );
  }

  executeHistory(n) {
    const entry = this.get(n);
    if (!entry) {
      throw new Error(`历史记录 #${n} 不存在`);
    }
    return entry.command;
  }
}

module.exports = HistoryManager;
