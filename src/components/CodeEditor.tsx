import CodeMirror from '@uiw/react-codemirror'
import { EditorView } from '@codemirror/view'
import { cpp } from '@codemirror/lang-cpp'
import { oneDark } from '@codemirror/theme-one-dark'

const extensions = [cpp(), EditorView.lineWrapping]

interface Props {
  value: string
  onChange: (value: string) => void
}

export function CodeEditor({ value, onChange }: Props) {
  return (
    <div className="cm-wrapper">
      <CodeMirror
        value={value}
        height="100%"
        style={{ height: '100%', minHeight: 0 }}
        theme={oneDark}
        extensions={extensions}
        onChange={onChange}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: true,
        }}
      />
    </div>
  )
}
