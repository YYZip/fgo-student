document.addEventListener('copy', function(e) {
    var target = e.target;
    if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA' && target.tagName !== 'SELECT') {
        e.preventDefault();
    }
});

document.addEventListener('contextmenu', function(e) {
    var target = e.target;
    if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA' && target.tagName !== 'SELECT') {
        e.preventDefault();
    }
});

// 颜色切换
var colorPicker = document.getElementById('color-picker');
var titleColorPicker = document.getElementById('title-color-picker');
var exportBtn = document.querySelector('.export-btn');

function updateColor(primaryColor) {
    document.documentElement.style.setProperty('--card-primary', primaryColor);
    exportBtn.style.backgroundColor = primaryColor;
}

function updateTitleColor(titleColor) {
    document.documentElement.style.setProperty('--card-title-color', titleColor);
}

updateColor(colorPicker.value);
updateTitleColor(titleColorPicker.value);

var colorManuallyChanged = false;
var titleColorManuallyChanged = false;

colorPicker.addEventListener('input', function(e) {
    colorManuallyChanged = true;
    updateColor(e.target.value);
});

titleColorPicker.addEventListener('input', function(e) {
    titleColorManuallyChanged = true;
    updateTitleColor(e.target.value);
});

// 照片上传
var photoUpload = document.getElementById('photo-upload');
var photoArea = document.getElementById('photo-area');
var cropModal = document.getElementById('crop-modal');
var cropCanvas = document.getElementById('crop-canvas');
var cropCanvasWrapper = document.getElementById('crop-canvas-wrapper');
var cropBox = document.getElementById('crop-box');
var cropCancel = document.getElementById('crop-cancel');
var cropConfirm = document.getElementById('crop-confirm');

var originalImage = null;
var cropRatio = 280 / 330;
var scaleRatio = 1;

photoUpload.addEventListener('change', function(e) {
    var file = e.target.files[0];
    if (file) {
        var reader = new FileReader();
        reader.onload = function(event) {
            var img = new Image();
            img.onload = function() {
                originalImage = img;
                showCropModal(img);
            };
            img.onerror = function() {
                alert('图片加载失败，请尝试其他图片');
            };
            img.src = event.target.result;
        };
        reader.onerror = function() {
            alert('文件读取失败，请尝试其他图片');
        };
        reader.readAsDataURL(file);
    }
});

function showCropModal(img) {
    var maxWidth = Math.min(600, window.innerWidth * 0.85);
    var maxHeight = Math.min(500, window.innerHeight * 0.6);
    var width = img.width;
    var height = img.height;

    if (width > maxWidth) {
        height = height * (maxWidth / width);
        width = maxWidth;
    }
    if (height > maxHeight) {
        width = width * (maxHeight / height);
        height = maxHeight;
    }

    scaleRatio = img.width / width;

    cropCanvas.width = width;
    cropCanvas.height = height;
    cropCanvasWrapper.style.width = width + 'px';
    cropCanvasWrapper.style.height = height + 'px';

    var ctx = cropCanvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    var boxWidth, boxHeight;
    if (width / height > cropRatio) {
        boxHeight = height * 0.8;
        boxWidth = boxHeight * cropRatio;
    } else {
        boxWidth = width * 0.8;
        boxHeight = boxWidth / cropRatio;
    }

    var boxX = (width - boxWidth) / 2;
    var boxY = (height - boxHeight) / 2;

    setCropBox(boxX, boxY, boxWidth, boxHeight);

    cropModal.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function setCropBox(x, y, w, h) {
    cropBox.style.left = x + 'px';
    cropBox.style.top = y + 'px';
    cropBox.style.width = w + 'px';
    cropBox.style.height = h + 'px';
}

var isDragging = false;
var isResizing = false;
var resizeHandle = null;
var dragStartX, dragStartY;
var boxStartX, boxStartY, boxStartW, boxStartH;

cropBox.addEventListener('pointerdown', function(e) {
    if (e.target.classList.contains('crop-handle')) return;
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    boxStartX = parseFloat(cropBox.style.left);
    boxStartY = parseFloat(cropBox.style.top);
    e.target.setPointerCapture(e.pointerId);
});

document.addEventListener('pointermove', function(e) {
    if (isDragging) {
        var dx = e.clientX - dragStartX;
        var dy = e.clientY - dragStartY;

        var newX = boxStartX + dx;
        var newY = boxStartY + dy;

        var maxX = cropCanvas.width - parseFloat(cropBox.style.width);
        var maxY = cropCanvas.height - parseFloat(cropBox.style.height);

        newX = Math.max(0, Math.min(newX, maxX));
        newY = Math.max(0, Math.min(newY, maxY));

        setCropBox(newX, newY, parseFloat(cropBox.style.width), parseFloat(cropBox.style.height));
    } else if (isResizing && resizeHandle) {
        var dx = e.clientX - dragStartX;
        var dy = e.clientY - dragStartY;
        var minSize = 50;

        var newLeft = boxStartX;
        var newRight = boxStartX + boxStartW;
        var newTop = boxStartY;
        var newBottom = boxStartY + boxStartH;

        if (resizeHandle.contains('bottom-right')) {
            newRight = boxStartX + boxStartW + dx;
            newBottom = boxStartY + boxStartH + dy;
        } else if (resizeHandle.contains('top-right')) {
            newRight = boxStartX + boxStartW + dx;
            newTop = boxStartY + dy;
        } else if (resizeHandle.contains('bottom-left')) {
            newLeft = boxStartX + dx;
            newBottom = boxStartY + boxStartH + dy;
        } else if (resizeHandle.contains('top-left')) {
            newLeft = boxStartX + dx;
            newTop = boxStartY + dy;
        }

        newLeft = Math.max(0, newLeft);
        newTop = Math.max(0, newTop);
        newRight = Math.min(cropCanvas.width, newRight);
        newBottom = Math.min(cropCanvas.height, newBottom);

        var currentW = newRight - newLeft;
        var currentH = newBottom - newTop;

        if (currentW < minSize) {
            if (resizeHandle.contains('left')) {
                newLeft = newRight - minSize;
            } else {
                newRight = newLeft + minSize;
            }
            currentW = minSize;
        }
        if (currentH < minSize) {
            if (resizeHandle.contains('top')) {
                newTop = newBottom - minSize;
            } else {
                newBottom = newTop + minSize;
            }
            currentH = minSize;
        }

        var targetW = currentW;
        var targetH = targetW / cropRatio;

        if (targetH > currentH) {
            targetH = currentH;
            targetW = targetH * cropRatio;
        }

        if (resizeHandle.contains('bottom-right')) {
            newRight = newLeft + targetW;
            newBottom = newTop + targetH;
        } else if (resizeHandle.contains('top-right')) {
            newRight = newLeft + targetW;
            newBottom = newTop + targetH;
        } else if (resizeHandle.contains('bottom-left')) {
            newLeft = newRight - targetW;
            newBottom = newTop + targetH;
        } else if (resizeHandle.contains('top-left')) {
            newLeft = newRight - targetW;
            newTop = newBottom - targetH;
        }

        newLeft = Math.max(0, newLeft);
        newTop = Math.max(0, newTop);
        newRight = Math.min(cropCanvas.width, newRight);
        newBottom = Math.min(cropCanvas.height, newBottom);

        var finalW = newRight - newLeft;
        var finalH = newBottom - newTop;

        if (finalW < minSize) {
            finalW = minSize;
            finalH = finalW / cropRatio;
            newLeft = (newLeft + newRight - finalW) / 2;
            newTop = (newTop + newBottom - finalH) / 2;
        }

        setCropBox(newLeft, newTop, finalW, finalH);
    }
});

document.addEventListener('pointerup', function() {
    isDragging = false;
    isResizing = false;
    resizeHandle = null;
});

document.addEventListener('pointercancel', function() {
    isDragging = false;
    isResizing = false;
    resizeHandle = null;
});

var handles = document.querySelectorAll('.crop-handle');
handles.forEach(function(handle) {
    handle.addEventListener('pointerdown', function(e) {
        e.stopPropagation();
        isResizing = true;
        resizeHandle = handle.classList;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        boxStartX = parseFloat(cropBox.style.left);
        boxStartY = parseFloat(cropBox.style.top);
        boxStartW = parseFloat(cropBox.style.width);
        boxStartH = parseFloat(cropBox.style.height);
        e.target.setPointerCapture(e.pointerId);
    });
});

function closeCropModal() {
    cropModal.classList.remove('show');
    document.body.style.overflow = '';
}

cropCancel.addEventListener('click', closeCropModal);

cropConfirm.addEventListener('click', function() {
    var x = parseFloat(cropBox.style.left) * scaleRatio;
    var y = parseFloat(cropBox.style.top) * scaleRatio;
    var w = parseFloat(cropBox.style.width) * scaleRatio;
    var h = parseFloat(cropBox.style.height) * scaleRatio;

    var outputCanvas = document.createElement('canvas');
    outputCanvas.width = 280;
    outputCanvas.height = 330;

    var ctx = outputCanvas.getContext('2d');
    ctx.drawImage(originalImage, x, y, w, h, 0, 0, 280, 330);

    var croppedDataUrl = outputCanvas.toDataURL('image/png');
    photoArea.innerHTML = '<img src="' + croppedDataUrl + '" alt="证件照">';

    closeCropModal();
});

// 字间距自动调节
function autoFitLetterSpacing(element, defaultLS, minLS) {
    if (!element) return;

    var npName = element.querySelector('.np-name');
    var npReading = element.querySelector('.np-reading');

    if (npName || npReading) {
        var availableWidth = element.clientWidth;

        if (npName) {
            npName.style.letterSpacing = defaultLS + 'px';
            var nameScrollWidth = npName.scrollWidth;
            if (nameScrollWidth > availableWidth + 1) {
                var low = minLS;
                var high = defaultLS;
                var best = minLS;
                while (high - low > 0.05) {
                    var mid = (low + high) / 2;
                    npName.style.letterSpacing = mid + 'px';
                    if (npName.scrollWidth <= availableWidth + 1) {
                        best = mid;
                        low = mid;
                    } else {
                        high = mid;
                    }
                }
                npName.style.letterSpacing = best + 'px';
            }
        }

        if (npReading) {
            npReading.style.letterSpacing = defaultLS + 'px';
            var readingScrollWidth = npReading.scrollWidth;
            if (readingScrollWidth > availableWidth + 1) {
                var low = minLS;
                var high = defaultLS;
                var best = minLS;
                while (high - low > 0.05) {
                    var mid = (low + high) / 2;
                    npReading.style.letterSpacing = mid + 'px';
                    if (npReading.scrollWidth <= availableWidth + 1) {
                        best = mid;
                        low = mid;
                    } else {
                        high = mid;
                    }
                }
                npReading.style.letterSpacing = best + 'px';
            }
        }
        return;
    }

    element.style.letterSpacing = defaultLS + 'px';

    var availableWidth = element.clientWidth;
    var scrollWidth = element.scrollWidth;

    if (scrollWidth <= availableWidth + 1) {
        return;
    }

    var low = minLS;
    var high = defaultLS;
    var best = minLS;

    while (high - low > 0.05) {
        var mid = (low + high) / 2;
        element.style.letterSpacing = mid + 'px';

        if (element.scrollWidth <= availableWidth + 1) {
            best = mid;
            low = mid;
        } else {
            high = mid;
        }
    }

    element.style.letterSpacing = best + 'px';
}

function autoFitAllText() {
    autoFitLetterSpacing(document.getElementById('display-name'), 1.5, -12);
    autoFitLetterSpacing(document.getElementById('display-class'), 1, -6);
    autoFitLetterSpacing(document.getElementById('display-attribute'), 1, -6);
    autoFitLetterSpacing(document.getElementById('display-noble-phantasm'), 1, -6);
}

// 文本修改
function bindTextInput(inputId, displayId) {
    var input = document.getElementById(inputId);
    var display = document.getElementById(displayId);
    input.addEventListener('input', function(e) {
        display.textContent = e.target.value || '——';
        autoFitAllText();
    });
}

bindTextInput('input-university', 'display-university');
bindTextInput('input-university-ja', 'display-university-ja');
bindTextInput('input-name', 'display-name');
bindTextInput('input-id', 'display-id');

// 职阶
var selectClass = document.getElementById('select-class');
var inputClassCustom = document.getElementById('input-class-custom');
var displayClass = document.getElementById('display-class');

function updateClassDisplay() {
    var customValue = inputClassCustom.value.trim();
    if (customValue) {
        displayClass.textContent = customValue;
    } else {
        displayClass.textContent = selectClass.value || '——';
    }
    autoFitAllText();
}

selectClass.addEventListener('change', updateClassDisplay);
inputClassCustom.addEventListener('input', updateClassDisplay);
selectClass.value = 'セイバー';
updateClassDisplay();

// 属性
var selectAttribute = document.getElementById('select-attribute');
var inputAttributeCustom = document.getElementById('input-attribute-custom');
var selectAttribute2 = document.getElementById('select-attribute2');
var inputAttribute2Custom = document.getElementById('input-attribute2-custom');
var displayAttribute = document.getElementById('display-attribute');

// 属性颜色映射
var attributeColors = {
    '善': '#172A88',    // 蓝
    '恶': '#E53935',    // 红
    '中庸': '#FEE6B3',  // 黄
    '狂': '#888889',    // 灰
    '夏': '#FF8813' ,    // 橙
    '花嫁': '#F659A6'     // 粉
};

var attributeTitleColors = {
    '善': '#ffffff',
    '恶': '#ffffff',
    '中庸': '#8B4513',  // 棕
    '狂': '#ffffff',
    '夏': '#ffffff',
    '花嫁': '#ffffff' 
};

function applyAttributeColors(attr, allowColor = true, allowTitleColor = true) {
    if (allowColor && attributeColors[attr]) {
        updateColor(attributeColors[attr]);
        colorPicker.value = attributeColors[attr];
    }
    if (allowTitleColor && attributeTitleColors[attr]) {
        updateTitleColor(attributeTitleColors[attr]);
        titleColorPicker.value = attributeTitleColors[attr];
    }
}

function updateAttributeDisplay() {
    var attr1, attr2;

    var customAttr1 = inputAttributeCustom.value.trim();
    if (customAttr1) {
        attr1 = customAttr1;
    } else {
        attr1 = selectAttribute.value;
    }

    var customAttr2 = inputAttribute2Custom.value.trim();
    if (customAttr2) {
        attr2 = customAttr2;
    } else {
        attr2 = selectAttribute2.value;
    }

    // 中间用・分隔
    if (attr1 && attr2) {
        displayAttribute.textContent = attr1 + '・' + attr2;
    } else if (attr1) {
        displayAttribute.textContent = attr1;
    } else {
        displayAttribute.textContent = '——';
    }

    // 根据属性2改色
    if (attr2) {
        applyAttributeColors(attr2, !colorManuallyChanged, !titleColorManuallyChanged);
    }

    autoFitAllText();
}

selectAttribute.addEventListener('change', updateAttributeDisplay);
inputAttributeCustom.addEventListener('input', updateAttributeDisplay);

// 属性2重置颜色
selectAttribute2.addEventListener('change', function() {
    colorManuallyChanged = false;
    titleColorManuallyChanged = false;
    var attr2 = selectAttribute2.value;
    if (attr2) {
        applyAttributeColors(attr2);
    }
    updateAttributeDisplay();
});

inputAttribute2Custom.addEventListener('input', updateAttributeDisplay);

selectAttribute.value = '秩序';
selectAttribute2.value = '善';
updateAttributeDisplay();

// 宝具
var inputNpName = document.getElementById('input-np-name');
var inputNpReading = document.getElementById('input-np-reading');
var displayNoblePhantasm = document.getElementById('display-noble-phantasm');

function updateNoblePhantasmDisplay() {
    var name = inputNpName.value.trim();
    var reading = inputNpReading.value.trim();

    if (name || reading) {
        displayNoblePhantasm.innerHTML = '<div class="np-reading">' + (reading || '') + '</div><div class="np-name">' + (name || '——') + '</div>';
    } else {
        displayNoblePhantasm.textContent = '——';
    }
    autoFitAllText();
}

inputNpName.addEventListener('input', updateNoblePhantasmDisplay);
inputNpReading.addEventListener('input', updateNoblePhantasmDisplay);
updateNoblePhantasmDisplay();

// 预览缩放
var CARD_WIDTH = 822;
var CARD_HEIGHT = 515;

function scaleCardPreview() {
    var preview = document.querySelector('.card-preview');
    var card = document.getElementById('student-card');
    var availableWidth = preview.clientWidth;
    var scale = Math.min(1, availableWidth / CARD_WIDTH);

    card.style.transform = 'scale(' + scale + ')';
    preview.style.height = (CARD_HEIGHT * scale) + 'px';
}

// 咕咕报静态版
var tips = [
    '👓 我从来没有觉得玩FGO开心过',
    '👓 我们来玩一辈子FGO吧！',
    '👓 不会日语，如果有错字也很正常（悲）',
    '👓 输入框优先级高于选择',
    '👓 官图就是822×515，觉得导出太糊可以直接截图',
    '👓 这个游戏能活11年，在座的各位都有责任',
    '👓 切换规则属性会改变颜色，选色之前先选这个',
    '👓 文本输入过长会太挤或超过边框……莫扎特加油',
    '👓 夏和花嫁本来有花纹，但我没做',
    '👓 善/恶本来是蓝红渐变，但我没做',
    '👓 右边本来有半透明校徽，但我没做'
];

function showRandomTip() {
    var tipsSection = document.getElementById('tips-section');
    if (tipsSection) {
        var randomIndex = Math.floor(Math.random() * tips.length);
        tipsSection.textContent = tips[randomIndex];
    }
}

document.addEventListener('DOMContentLoaded', function() {
    var tipsSection = document.getElementById('tips-section');
    if (tipsSection) {
        tipsSection.addEventListener('click', showRandomTip);
    }
});

window.addEventListener('load', function() {
    autoFitAllText();
    scaleCardPreview();
    showRandomTip();
});

window.addEventListener('resize', scaleCardPreview);

var studentCard = document.getElementById('student-card');

exportBtn.addEventListener('click', function() {
    exportBtn.disabled = true;
    exportBtn.textContent = '导出中...';

    var savedTransform = studentCard.style.transform;
    studentCard.style.transform = 'none';

    setTimeout(function() {
        html2canvas(studentCard, {
            scale: 1,
            width: 822,
            height: 515,
            useCORS: true,
            backgroundColor: '#ffffff',
            logging: false,
            allowTaint: true
        }).then(function(canvas) {
            var link = document.createElement('a');
            var name = document.getElementById('input-name').value || 'student';
            link.download = '学生证_' + name + '.png';
            link.href = canvas.toDataURL('image/png');
            link.click();

            studentCard.style.transform = savedTransform;

            exportBtn.disabled = false;
            exportBtn.textContent = '导出PNG图片';
        }).catch(function(error) {
            console.error('导出失败:', error);
            alert('导出失败，请重试');
            studentCard.style.transform = savedTransform;
            exportBtn.disabled = false;
            exportBtn.textContent = '导出PNG图片';
        });
    }, 500);
});
