// CoreStudio ??????
(() => {
const FloatingInput = ({ label, value, onChange, onFocus, onBlur, required, type = 'text', readOnly }) => {
            const [focused, setFocused] = React.useState(false);
            const inputRef = React.useRef(null);
            const hasValue = value !== undefined && value !== null && value.toString().length > 0;
            const isPickerInput = ['date', 'datetime-local', 'month', 'time'].includes(type);
            const openPicker = () => {
                if (!isPickerInput || readOnly || !inputRef.current) return;
                inputRef.current.focus();
                if (typeof inputRef.current.showPicker === 'function') {
                    try {
                        inputRef.current.showPicker();
                    } catch (err) {
                        // 部分浏览器只允许在用户点击时打开，失败时保持正常聚焦即可
                    }
                }
            };
            
            return (
                <div
                    className={`floating-container ${focused ? 'focused' : ''} ${hasValue ? 'has-value' : ''}`}
                    onClick={openPicker}
                    style={isPickerInput ? { cursor: 'pointer' } : undefined}
                >
                    <label className="floating-label" style={isPickerInput ? { cursor: 'pointer' } : undefined}>{label}</label>
                    {type === 'date' && !hasValue && (
                        <span
                            className="pointer-events-none absolute left-4 bottom-2.5 text-[14px] text-[#94A3B8]"
                            style={{ opacity: focused ? 1 : 0, transition: 'opacity 0.15s ease' }}
                        >
                            请选择
                        </span>
                    )}
                    <input 
                        ref={inputRef}
                        type={type}
                        required={required}
                        value={value}
                        readOnly={readOnly}
                        onChange={onChange}
                        onFocus={(e) => {
                            setFocused(true);
                            if (onFocus) onFocus(e);
                        }}
                        onBlur={(e) => {
                            setFocused(false);
                            if (onBlur) onBlur(e);
                        }}
                        className={type === 'date' && !hasValue ? 'floating-input lk-date-native-overlay' : 'floating-input'}
                        style={{ textAlign: 'left', cursor: isPickerInput ? 'pointer' : undefined }}
                    />
                </div>
            );
        };
        const FloatingTextarea = ({ label, value, onChange, onFocus, onBlur, rows = 4 }) => {
            const [focused, setFocused] = React.useState(false);
            const hasValue = value !== undefined && value !== null && value.toString().length > 0;
            
            return (
                <div className={`floating-textarea-container ${focused ? 'focused' : ''} ${hasValue ? 'has-value' : ''}`}>
                    <label className="floating-textarea-label">{label}</label>
                    <textarea 
                        rows={rows}
                        value={value}
                        onChange={onChange}
                        onFocus={(e) => {
                            setFocused(true);
                            if (onFocus) onFocus(e);
                        }}
                        onBlur={(e) => {
                            setFocused(false);
                            if (onBlur) onBlur(e);
                        }}
                        className="floating-textarea"
                    />
                </div>
            );
        };

        const FloatingTagInput = ({ label, tags, setTags, inputValue, setInputValue, onKeyDown, onFocus, onBlur }) => {
            const [focused, setFocused] = React.useState(false);
            const hasValue = tags.length > 0 || (inputValue !== undefined && inputValue !== null && inputValue.toString().length > 0);
            
            return (
                <div className={`floating-container ${focused ? 'focused' : ''} ${hasValue ? 'has-value' : ''} h-auto min-h-[56px] py-1.5 flex flex-wrap items-center gap-1.5`} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', height: 'auto', paddingTop: '6px', paddingBottom: '6px' }}>
                    <label className="floating-label">{label}</label>
                    {tags.map((tag, idx) => (
                        <span key={idx} style={{ marginTop: '18px' }} className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#F5F5F7] border border-[#E8E8ED]/60 rounded-full text-xs text-[#1D1D1F] font-medium select-none transition-all hover:bg-[#E8E8ED]">
                            <span>{tag}</span>
                            <button 
                                type="button"
                                onClick={() => setTags(tags.filter((_, i) => i !== idx))}
                                className="w-3.5 h-3.5 rounded-full flex items-center justify-center hover:bg-gray-300/60 text-gray-500 hover:text-gray-700 transition-colors text-[10px] font-bold"
                            >
                                &times;
                            </button>
                        </span>
                    ))}
                    <input 
                        type="text"
                        value={inputValue}
                        onChange={e => setInputValue(e.target.value)}
                        onKeyDown={onKeyDown}
                        onFocus={(e) => {
                            setFocused(true);
                            if (onFocus) onFocus(e);
                        }}
                        onBlur={(e) => {
                            setFocused(false);
                            if (onBlur) onBlur(e);
                        }}
                        style={{ marginTop: '18px', textAlign: 'left', fontSize: '13px' }}
                        className="flex-1 min-w-[120px] bg-transparent border-none outline-none p-0 text-[#1D1D1F] h-6 focus:ring-0"
                    />
                </div>
            );
        };

window.CoreStudioComponents = {
    FloatingInput,
    FloatingTextarea,
    FloatingTagInput
};
})();


