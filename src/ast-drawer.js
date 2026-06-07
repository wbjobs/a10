class ASTDrawer {
  constructor() {
    this.operators = ['+', '-', '*', '/', '^', '%'];
    this.horizontalGap = 2;
    this.verticalGap = 1;
  }

  buildAST(operations) {
    if (!operations || operations.length === 0) {
      return null;
    }

    const stack = [];
    
    for (const op of operations) {
      if (op.type === 'number') {
        stack.push({
          type: 'number',
          value: op.value,
          label: String(op.value),
          children: []
        });
      } else if (op.type === 'variable') {
        stack.push({
          type: 'variable',
          name: op.name,
          value: op.value,
          label: `${op.name}=${op.value}`,
          children: []
        });
      } else if (op.type === 'constant') {
        stack.push({
          type: 'constant',
          name: op.name,
          value: op.result,
          label: `${op.name}`,
          children: []
        });
      } else if (op.type === 'operator') {
        const right = stack.pop();
        const left = stack.pop();
        stack.push({
          type: 'operator',
          op: op.op,
          value: op.result,
          label: op.op,
          children: [left, right]
        });
      } else if (op.type === 'function') {
        const children = op.args.map(arg => ({
          type: 'number',
          value: arg,
          label: String(arg),
          children: []
        }));
        stack.push({
          type: 'function',
          name: op.name,
          value: op.result,
          label: op.name,
          children
        });
      } else if (op.type === 'userfunc') {
        const children = op.args.map(arg => ({
          type: 'number',
          value: arg,
          label: String(arg),
          children: []
        }));
        stack.push({
          type: 'userfunc',
          name: op.name,
          value: op.result,
          label: op.name,
          children
        });
      } else if (op.type === 'store') {
        stack.push({
          type: 'store',
          variable: op.variable,
          value: op.value,
          label: `-> ${op.variable}`,
          children: [{
            type: 'number',
            value: op.value,
            label: String(op.value),
            children: []
          }]
        });
      }
    }

    return stack[stack.length - 1] || null;
  }

  getTreeHeight(node) {
    if (!node || !node.children || node.children.length === 0) return 1;
    return 1 + Math.max(...node.children.map(c => this.getTreeHeight(c)));
  }

  getMaxLabelLength(node, maxLen = 0) {
    if (!node) return maxLen;
    maxLen = Math.max(maxLen, node.label.length);
    if (node.children) {
      for (const child of node.children) {
        maxLen = this.getMaxLabelLength(child, maxLen);
      }
    }
    return maxLen;
  }

  _calculateSubtreeWidth(node, cellWidth) {
    if (!node || !node.children || node.children.length === 0) {
      return cellWidth;
    }
    
    let totalWidth = 0;
    for (let i = 0; i < node.children.length; i++) {
      if (i > 0) totalWidth += this.horizontalGap;
      totalWidth += this._calculateSubtreeWidth(node.children[i], cellWidth);
    }
    
    return Math.max(cellWidth, totalWidth);
  }

  _layoutTree(node, cellWidth, leftBound = 0) {
    if (!node) return null;
    
    const nodeWidth = cellWidth;
    const hasChildren = node.children && node.children.length > 0;
    
    if (!hasChildren) {
      return {
        node,
        x: leftBound + Math.floor(nodeWidth / 2),
        width: nodeWidth,
        leftBound,
        rightBound: leftBound + nodeWidth,
        children: []
      };
    }
    
    const childLayouts = [];
    let currentX = leftBound;
    
    for (let i = 0; i < node.children.length; i++) {
      if (i > 0) {
        currentX += this.horizontalGap;
      }
      
      const childLayout = this._layoutTree(node.children[i], cellWidth, currentX);
      childLayouts.push(childLayout);
      currentX = childLayout.rightBound;
    }
    
    const totalWidth = currentX - leftBound;
    const centerX = leftBound + Math.floor(totalWidth / 2);
    
    return {
      node,
      x: centerX,
      width: totalWidth,
      leftBound,
      rightBound: currentX,
      children: childLayouts
    };
  }

  draw(operations, width = 80, height = 24) {
    const ast = this.buildAST(operations);
    if (!ast) {
      return ['(空表达式)'];
    }

    const treeHeight = this.getTreeHeight(ast);
    const maxLabelLen = this.getMaxLabelLength(ast);
    const cellWidth = Math.max(maxLabelLen + 2, 4);
    
    const layout = this._layoutTree(ast, cellWidth);
    const totalWidth = layout.width;
    
    if (totalWidth > width) {
      return this._drawCompact(operations, height);
    }
    
    const offset = Math.floor((width - totalWidth) / 2);
    
    const lines = [];
    this._drawLayout(layout, offset, 0, lines, cellWidth, width);
    
    return lines.slice(0, height);
  }

  _drawLayout(layout, offset, depth, lines, cellWidth, maxWidth) {
    if (!layout) return;
    
    const nodeLine = depth * 2;
    const connectorLine = depth * 2 + 1;
    
    if (!lines[nodeLine]) {
      lines[nodeLine] = '';
    }
    if (!lines[connectorLine]) {
      lines[connectorLine] = '';
    }
    
    const x = layout.x + offset;
    const label = layout.node.label;
    const paddedLabel = this._padCenter(label, cellWidth);
    const labelStart = x - Math.floor(cellWidth / 2);
    
    lines[nodeLine] = this._writeString(lines[nodeLine], labelStart, paddedLabel, maxWidth);
    
    if (layout.children && layout.children.length > 0) {
      const childCount = layout.children.length;
      
      for (let i = 0; i < childCount; i++) {
        const child = layout.children[i];
        const childX = child.x + offset;
        
        const startCol = Math.min(x, childX);
        const endCol = Math.max(x, childX);
        
        if (childCount > 1) {
          lines[connectorLine] = this._writeChar(lines[connectorLine], x, '┬', maxWidth);
          
          for (let col = startCol + 1; col < endCol; col++) {
            lines[connectorLine] = this._writeChar(lines[connectorLine], col, '─', maxWidth);
          }
          
          if (childX < x) {
            lines[connectorLine] = this._writeChar(lines[connectorLine], childX, '┌', maxWidth);
          } else if (childX > x) {
            lines[connectorLine] = this._writeChar(lines[connectorLine], childX, '┐', maxWidth);
          }
          
          lines[connectorLine] = this._writeChar(lines[connectorLine], childX, '┴', maxWidth);
        } else {
          lines[connectorLine] = this._writeChar(lines[connectorLine], x, '│', maxWidth);
        }
        
        this._drawLayout(child, offset, depth + 1, lines, cellWidth, maxWidth);
      }
    }
  }

  _writeString(line, pos, str, maxWidth) {
    if (pos < 0 || pos >= maxWidth) return line;
    
    while (line.length <= pos) {
      line += ' ';
    }
    
    const endPos = Math.min(pos + str.length, maxWidth);
    const actualStr = str.substring(0, endPos - pos);
    
    return line.substring(0, pos) + actualStr + line.substring(endPos);
  }

  _writeChar(line, pos, char, maxWidth) {
    if (pos < 0 || pos >= maxWidth) return line;
    
    while (line.length <= pos) {
      line += ' ';
    }
    
    return line.substring(0, pos) + char + line.substring(pos + 1);
  }

  _padCenter(str, width) {
    const len = str.length;
    if (len >= width) return str.substring(0, width);
    const left = Math.floor((width - len) / 2);
    const right = width - len - left;
    return ' '.repeat(left) + str + ' '.repeat(right);
  }

  _setCharAt(str, index, char) {
    if (index < 0 || index >= str.length) {
      while (str.length <= index) {
        str += ' ';
      }
    }
    return str.substring(0, index) + char + str.substring(index + 1);
  }

  drawCompact(operations) {
    const ast = this.buildAST(operations);
    if (!ast) return ['(空)'];
    
    const lines = [];
    this._drawCompactTree(ast, 0, '', true, lines);
    return lines;
  }

  _drawCompact(operations, height) {
    const lines = this.drawCompact(operations);
    return lines.slice(0, height);
  }

  _drawCompactTree(node, depth, prefix, isLast, lines) {
    if (!node) return;
    
    const connector = isLast ? '└── ' : '├── ';
    const valueStr = node.value !== undefined ? ` = ${this._formatNumber(node.value)}` : '';
    lines.push(prefix + connector + node.label + valueStr);
    
    if (node.children && node.children.length > 0) {
      const newPrefix = prefix + (isLast ? '    ' : '│   ');
      for (let i = 0; i < node.children.length; i++) {
        this._drawCompactTree(node.children[i], depth + 1, newPrefix, i === node.children.length - 1, lines);
      }
    }
  }

  _formatNumber(num) {
    if (typeof num !== 'number') return String(num);
    if (Number.isInteger(num)) return num.toString();
    return num.toFixed(6).replace(/\.?0+$/, '');
  }

  drawDeepTree(operations, width = 120, height = 40) {
    return this.draw(operations, width, height);
  }
}

module.exports = ASTDrawer;
