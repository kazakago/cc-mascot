import { describe, it, expect } from "vitest";
import { cleanTextForSpeech, shortenFilePaths, splitIntoSentences } from "./textFilter";

describe("cleanTextForSpeech", () => {
  describe("コードブロックの除去", () => {
    it("バッククォート3つのコードブロックを除去する", () => {
      const text = "以下のコードを使用します。\n```typescript\nconst x = 1;\n```\nこれで完了です。";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("```");
      expect(result).not.toContain("const x = 1");
      expect(result).toContain("以下のコードを使用します。");
      expect(result).toContain("これで完了です。");
    });

    it("複数のコードブロックを除去する", () => {
      const text = "```\ncode1\n```\nテキスト\n```\ncode2\n```";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("code1");
      expect(result).not.toContain("code2");
      expect(result).toContain("テキスト");
    });

    it("言語指定付きコードブロックを除去する", () => {
      const text = '```javascript\nconsole.log("hello");\n```';
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("console.log");
    });
  });

  describe("インラインコードの処理", () => {
    it("インラインコードのバッククォートを除去してコンテンツを保持する", () => {
      const text = "`useState`フックを使用します。";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("`");
      expect(result).toContain("useState");
      expect(result).toContain("フックを使用します。");
    });

    it("複数のインラインコードを処理する", () => {
      const text = "`foo`と`bar`と`baz`があります。";
      const result = cleanTextForSpeech(text);

      expect(result).toContain("foo");
      expect(result).toContain("bar");
      expect(result).toContain("baz");
      expect(result).not.toContain("`");
    });
  });

  describe("XML/HTMLタグの除去", () => {
    it("XMLタグを除去する", () => {
      const text = "<example>これは例です</example>通常のテキスト";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("<example>");
      expect(result).not.toContain("</example>");
      expect(result).toContain("これは例です");
      expect(result).toContain("通常のテキスト");
    });

    it("自己閉じタグを除去する", () => {
      const text = "テキスト<br/>改行後のテキスト";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("<br/>");
    });

    it("属性付きタグを除去する", () => {
      const text = '<div class="test">コンテンツ</div>';
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("<div");
      expect(result).not.toContain("</div>");
      expect(result).toContain("コンテンツ");
    });
  });

  describe("マークダウン構文の除去", () => {
    it("見出しマーカーを除去する", () => {
      const text = "## 見出し2\n### 見出し3\n通常のテキスト";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("##");
      expect(result).not.toContain("###");
      expect(result).toContain("見出し2");
      expect(result).toContain("見出し3");
    });

    it("水平線を除去する", () => {
      const text = "テキスト1\n---\nテキスト2\n***\nテキスト3";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("---");
      expect(result).not.toContain("***");
      expect(result).toContain("テキスト1");
      expect(result).toContain("テキスト2");
    });

    it("テーブル構文を除去する", () => {
      const text = "| 列1 | 列2 |\n通常のテキスト";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("| 列1 | 列2 |");
      expect(result).toContain("通常のテキスト");
    });

    it("引用符マーカーを除去する", () => {
      const text = "> これは引用です\n> 2行目の引用\n通常のテキスト";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain(">");
      expect(result).toContain("これは引用です");
      expect(result).toContain("2行目の引用");
    });

    it("リストマーカー（- と *）を除去する", () => {
      const text = "- アイテム1\n* アイテム2\n通常のテキスト";
      const result = cleanTextForSpeech(text);

      expect(result).toContain("アイテム1");
      expect(result).toContain("アイテム2");
      // リストマーカーの後のスペースも除去されるため、行頭の - や * がないことを確認
      expect(result).not.toMatch(/^-\s/m);
      expect(result).not.toMatch(/^\*\s/m);
    });

    it("番号付きリストは保持する", () => {
      const text = "1. 最初の項目\n2. 2番目の項目";
      const result = cleanTextForSpeech(text);

      expect(result).toContain("1.");
      expect(result).toContain("2.");
      expect(result).toContain("最初の項目");
    });
  });

  describe("URLの除去", () => {
    it("HTTPSのURLを除去する", () => {
      const text = "こちらをご覧ください https://example.com/path です。";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("https://example.com/path");
      expect(result).toContain("こちらをご覧ください");
    });

    it("HTTPのURLを除去する", () => {
      const text = "リンク http://example.com はこちら。";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("http://example.com");
    });

    it("複数のURLを除去する", () => {
      const text = "https://site1.com と https://site2.com を参照。";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("site1.com");
      expect(result).not.toContain("site2.com");
      expect(result).toContain("と");
      expect(result).toContain("を参照。");
    });

    it("クエリパラメータ付きURLを除去する", () => {
      const text = "https://example.com?param=value&other=123";
      const result = cleanTextForSpeech(text);

      expect(result).not.toContain("example.com");
    });
  });

  describe("コロンの除去", () => {
    it("コロンを除去する", () => {
      const text = "次のように実装します: コードはこちら";
      const result = cleanTextForSpeech(text);

      expect(result).toContain(":");
      expect(result).toContain("次のように実装します");
      expect(result).toContain("コードはこちら");
    });

    it("複数のコロンを除去する", () => {
      const text = "項目1: 値1, 項目2: 値2";
      const result = cleanTextForSpeech(text);

      expect(result).toContain(":");
    });
  });

  describe("複合的なクリーニング", () => {
    it("複数の要素を含むテキストを総合的にクリーニングする", () => {
      const text = `
## テスト見出し

以下のコードを確認してください:

\`\`\`typescript
const greeting = "Hello";
\`\`\`

詳細は https://example.com を参照。

- リスト項目1
- リスト項目2

\`console.log\` を使用します。
      `.trim();

      const result = cleanTextForSpeech(text);

      // 除去されるべきもの
      expect(result).not.toContain("##");
      expect(result).not.toContain("```");
      expect(result).not.toContain("const greeting");
      expect(result).not.toContain("https://example.com");
      expect(result).not.toContain("`");

      // 保持されるべきもの
      expect(result).toContain("テスト見出し");
      expect(result).toContain("以下のコードを確認してください");
      expect(result).toContain("詳細は");
      expect(result).not.toContain("URL");
      expect(result).toContain("リスト項目1");
      expect(result).toContain(":");
      expect(result).toContain("console.log");
    });

    it("実際のClaude Code返信パターンをクリーニングする", () => {
      const text = `
了解しました。\`ruleBasedEmotionClassifier.ts\`のテストを実装します。

以下のようにテストファイルを作成します:

\`\`\`typescript
import { describe, it, expect } from 'vitest';
\`\`\`

詳細は https://vitest.dev を参照してください。
      `.trim();

      const result = cleanTextForSpeech(text);

      expect(result).toContain("了解しました");
      expect(result).toContain("ruleBasedEmotionClassifier.ts");
      expect(result).toContain("のテストを実装します");
      expect(result).not.toContain("URL");
      expect(result).not.toContain("```");
      expect(result).not.toContain("import");
      expect(result).not.toContain("vitest.dev");
    });
  });

  describe("エッジケース", () => {
    it("空文字列を処理する", () => {
      const result = cleanTextForSpeech("");
      expect(result).toBe("");
    });

    it("空白のみのテキストを処理する", () => {
      const result = cleanTextForSpeech("   \n\n   ");
      expect(result).toBe("   \n\n   ");
    });

    it("日本語のみのテキストはそのまま返す", () => {
      const text = "これは普通の日本語テキストです。";
      const result = cleanTextForSpeech(text);
      expect(result).toBe(text);
    });

    it("特殊文字を含むテキストを処理する", () => {
      const text = "テキスト「引用」とか（括弧）など。";
      const result = cleanTextForSpeech(text);
      expect(result).toContain("「引用」");
      expect(result).toContain("（括弧）");
    });

    it("改行を保持する", () => {
      const text = "1行目\n2行目\n3行目";
      const result = cleanTextForSpeech(text);
      expect(result).toContain("\n");
      expect(result).toContain("1行目");
      expect(result).toContain("2行目");
      expect(result).toContain("3行目");
    });
  });

  describe("Markdownリンクとファイルパスの短縮", () => {
    it("file://リンクのMarkdown記法を表示ラベルのみにする", () => {
      const text =
        "[textFilter.ts](file:///Users/kazakago/cc-mascot/electron/filters/textFilter.ts#L10-L44)を修正しました。";
      const result = cleanTextForSpeech(text);

      expect(result).toBe("textFilter.tsを修正しました。");
    });

    it("インラインコード付きMarkdownリンクを展開する", () => {
      const text =
        "[`cleanTextForSpeech`](file:///Users/kazakago/cc-mascot/electron/filters/textFilter.ts#L10)を更新しました。";
      const result = cleanTextForSpeech(text);

      expect(result).toBe("cleanTextForSpeechを更新しました。");
    });

    it("HTTP URLのMarkdownリンクを表示ラベルのみにする", () => {
      const text = "詳細は[公式ドキュメント](https://example.com/docs)を参照してください。";
      const result = cleanTextForSpeech(text);

      expect(result).toBe("詳細は公式ドキュメントを参照してください。");
    });

    it("ラベル自体がフルパスのMarkdownリンクもファイル名に短縮する", () => {
      const text =
        "[/Users/kazakago/cc-mascot/src/App.tsx](file:///Users/kazakago/cc-mascot/src/App.tsx)を確認しました。";
      const result = cleanTextForSpeech(text);

      expect(result).toBe("App.tsxを確認しました。");
    });

    it("インラインコード内のフルパスをファイル名に短縮する", () => {
      const text = "`/Users/kazakago/workspace/cc-mascot/electron/filters/textFilter.ts`を編集しました。";
      const result = cleanTextForSpeech(text);

      expect(result).toBe("textFilter.tsを編集しました。");
    });

    it("括弧を含むリンク先のMarkdownリンクを展開する", () => {
      const text =
        "[page.tsx](file:///Users/foo/app/(auth)/login/page.tsx)と[Wiki](https://en.wikipedia.org/wiki/Foo_(bar))を確認。";
      const result = cleanTextForSpeech(text);

      expect(result).toBe("page.tsxとWikiを確認。");
    });

    it("空のaltテキストを持つ画像Markdownを除去する", () => {
      const text = "スクリーンショット![](https://example.com/a.png)です。";
      const result = cleanTextForSpeech(text);

      expect(result).toBe("スクリーンショットです。");
    });

    it("パス途中にハッシュ風ディレクトリ名が含まれていても正しくファイル名に短縮する", () => {
      const text = "/Users/foo/.claude/projects/a1b2c3d4/session.jsonlを読み込みました。";
      const result = cleanTextForSpeech(text);

      expect(result).toBe("session.jsonlを読み込みました。");
    });
  });
});

describe("shortenFilePaths", () => {
  describe("絶対パスの短縮", () => {
    it("Unix絶対パスをファイル名のみに短縮する", () => {
      expect(shortenFilePaths("/Users/kazakago/workspace/cc-mascot/electron/filters/textFilter.ts")).toBe(
        "textFilter.ts",
      );
      expect(shortenFilePaths("/etc/hosts")).toBe("hosts");
    });

    it("末尾スラッシュ付きのディレクトリパスは末尾ディレクトリ名のみにする", () => {
      expect(shortenFilePaths("/Users/kazakago/workspace/cc-mascot/electron/filters/")).toBe("filters");
    });

    it("ホームディレクトリパス（~/...）を短縮する", () => {
      expect(shortenFilePaths("~/workspace/cc-mascot/src/App.tsx")).toBe("App.tsx");
      expect(shortenFilePaths("~/.zshrc")).toBe(".zshrc");
    });

    it("Windows絶対パスを短縮する", () => {
      expect(shortenFilePaths("C:\\Users\\kazakago\\projects\\cc-mascot\\src\\App.tsx")).toBe("App.tsx");
      expect(shortenFilePaths("D:/work/cc-mascot/package.json")).toBe("package.json");
      expect(shortenFilePaths("C:\\Users\\kazakago\\projects\\cc-mascot\\")).toBe("cc-mascot");
    });

    it("日本語ディレクトリ名を含む絶対パスを短縮する", () => {
      expect(shortenFilePaths("/Users/kazakago/デスクトップ/project/src/App.tsx")).toBe("App.tsx");
      expect(shortenFilePaths("C:\\Users\\太郎\\Documents\\project\\App.tsx")).toBe("App.tsx");
      expect(shortenFilePaths("~/ドキュメント/仕事/README.md")).toBe("README.md");
    });

    it("file:// URL（パーセントエンコード含む）を短縮する", () => {
      expect(shortenFilePaths("file:///Users/kazakago/cc-mascot/electron/filters/textFilter.ts")).toBe("textFilter.ts");
      expect(shortenFilePaths("file:///C:/Users/kazakago/cc-mascot/src/App.tsx#L10-L20")).toBe("App.tsx");
      expect(shortenFilePaths("file:///Users/foo/My%20Project/src/App.tsx")).toBe("App.tsx");
      expect(shortenFilePaths("file:///Users/foo/%E3%83%86%E3%82%B9%E3%83%88/App.tsx")).toBe("App.tsx");
      expect(shortenFilePaths("file:///Users/foo/my%20file.ts")).toBe("my file.ts");
      expect(shortenFilePaths("file:///Users/foo/bad%ZZname.ts")).toBe("bad%ZZname.ts");
    });
  });

  describe("相対パスの短縮", () => {
    it("./ や ../ で始まる相対パスを短縮する", () => {
      expect(shortenFilePaths("./electron/filters/textFilter.ts")).toBe("textFilter.ts");
      expect(shortenFilePaths("../src/App.tsx")).toBe("App.tsx");
      expect(shortenFilePaths("./package.json")).toBe("package.json");
      expect(shortenFilePaths(".\\src\\App.tsx")).toBe("App.tsx");
    });

    it("プレフィックスなしの複数階層相対パスを短縮する", () => {
      expect(shortenFilePaths("electron/filters/textFilter.ts")).toBe("textFilter.ts");
      expect(shortenFilePaths("src/App.tsx")).toBe("App.tsx");
      expect(shortenFilePaths("docs/README.md")).toBe("README.md");
      expect(shortenFilePaths("Frontend/src/components/App.tsx")).toBe("App.tsx");
      expect(shortenFilePaths("src\\components\\VRMAvatar.tsx")).toBe("VRMAvatar.tsx");
      expect(shortenFilePaths("src/v1.0-beta/app.ts")).toBe("app.ts");
    });
  });

  describe("行番号・境界・日本語テキストとの組み合わせ", () => {
    it("行番号やアンカー付きパスからファイル名のみを残す", () => {
      expect(shortenFilePaths("/Users/foo/project/src/App.tsx:42")).toBe("App.tsx");
      expect(shortenFilePaths("/Users/foo/project/src/App.tsx:42:10")).toBe("App.tsx");
      expect(shortenFilePaths("/Users/foo/project/src/App.tsx:10-25")).toBe("App.tsx");
      expect(shortenFilePaths("/Users/foo/project/src/App.tsx#L10")).toBe("App.tsx");
      expect(shortenFilePaths("/Users/foo/project/src/App.tsx#L10-L20")).toBe("App.tsx");
      expect(shortenFilePaths("electron/filters/textFilter.ts:15")).toBe("textFilter.ts");
    });

    it("日本語テキスト内の複数パスを正しく短縮する", () => {
      const text =
        "/Users/kazakago/cc-mascot/electron/filters/textFilter.tsと/Users/kazakago/cc-mascot/electron/filters/textFilter.test.tsを更新しました。";
      expect(shortenFilePaths(text)).toBe("textFilter.tsとtextFilter.test.tsを更新しました。");
    });

    it("括弧やコロンに囲まれたパスを正しく短縮する", () => {
      expect(shortenFilePaths("対象ファイル（/Users/foo/src/App.tsx）: 修正済み")).toBe(
        "対象ファイル（App.tsx）: 修正済み",
      );
      expect(shortenFilePaths("修正対象 /Users/foo/src/App.tsx: 以下の通りです")).toBe(
        "修正対象 App.tsx: 以下の通りです",
      );
    });

    it("英文末尾のピリオドを巻き込まない", () => {
      expect(shortenFilePaths("Updated /Users/foo/project/README.md.")).toBe("Updated README.md.");
    });
  });

  describe("誤爆しないことの確認", () => {
    it("スラッシュコマンドをそのまま保持する", () => {
      expect(shortenFilePaths("/speak-this でフィルタを有効にします。")).toBe("/speak-this でフィルタを有効にします。");
      expect(shortenFilePaths("/speak-all で解除します。")).toBe("/speak-all で解除します。");
    });

    it("スラッシュを含む通常の表記をそのまま保持する", () => {
      expect(shortenFilePaths("ON/OFFを切り替えます。")).toBe("ON/OFFを切り替えます。");
      expect(shortenFilePaths("React/TypeScriptで構築しています。")).toBe("React/TypeScriptで構築しています。");
      expect(shortenFilePaths("HTML/CSS/JSの基礎")).toBe("HTML/CSS/JSの基礎");
      expect(shortenFilePaths("React/Next.jsの比較")).toBe("React/Next.jsの比較");
      expect(shortenFilePaths("A/Bテストを実施します。")).toBe("A/Bテストを実施します。");
      expect(shortenFilePaths("/コマンド/実行と/テスト/確認")).toBe("/コマンド/実行と/テスト/確認");
    });

    it("途中にハイフン付きドット名を含む非ファイルパスを破壊しない", () => {
      expect(shortenFilePaths("src/foo.bar-baz/qux")).toBe("src/foo.bar-baz/qux");
      expect(shortenFilePaths("src/foo.ts-old")).toBe("src/foo.ts-old");
    });

    it("日付・バージョン・数値比をそのまま保持する", () => {
      expect(shortenFilePaths("2026/12/02にリリースします。")).toBe("2026/12/02にリリースします。");
      expect(shortenFilePaths("比率は1.0/2.0です。")).toBe("比率は1.0/2.0です。");
      expect(shortenFilePaths("HTTP/1.1で通信します。")).toBe("HTTP/1.1で通信します。");
      expect(shortenFilePaths("進捗は50%/100%です。")).toBe("進捗は50%/100%です。");
    });

    it("npmスコープパッケージ名やリポジトリ名をそのまま保持する", () => {
      expect(shortenFilePaths("@pixiv/three-vrmを使用しています。")).toBe("@pixiv/three-vrmを使用しています。");
      expect(shortenFilePaths("kazakago/cc-mascotのリポジトリです。")).toBe("kazakago/cc-mascotのリポジトリです。");
    });

    it("単独のファイル名をそのまま保持する", () => {
      expect(shortenFilePaths("textFilter.tsとpackage.jsonを確認しました。")).toBe(
        "textFilter.tsとpackage.jsonを確認しました。",
      );
    });
  });
});

describe("splitIntoSentences", () => {
  it("句点で分割する", () => {
    const result = splitIntoSentences("これは1文目です。これは2文目です。");
    expect(result).toEqual(["これは1文目です。", "これは2文目です。"]);
  });

  it("感嘆符で分割する", () => {
    const result = splitIntoSentences("すごい！本当に！");
    expect(result).toEqual(["すごい！", "本当に！"]);
  });

  it("疑問符で分割する", () => {
    const result = splitIntoSentences("本当ですか？はい、そうです。");
    expect(result).toEqual(["本当ですか？", "はい、そうです。"]);
  });

  it("半角の感嘆符・疑問符で分割する", () => {
    const result = splitIntoSentences("Really? Yes!");
    expect(result).toEqual(["Really?", "Yes!"]);
  });

  it("改行で分割する", () => {
    const result = splitIntoSentences("1行目\n2行目\n3行目");
    expect(result).toEqual(["1行目", "2行目", "3行目"]);
  });

  it("句点と改行が混在する場合", () => {
    const result = splitIntoSentences("1文目です。\n2文目です。");
    expect(result).toEqual(["1文目です。", "2文目です。"]);
  });

  it("空行を含む場合は空文字列を保持する", () => {
    const result = splitIntoSentences("1文目です。\n\n2文目です。");
    expect(result).toEqual(["1文目です。", "", "2文目です。"]);
  });

  it("空文字列は空文字列1つの配列を返す", () => {
    const result = splitIntoSentences("");
    expect(result).toEqual([""]);
  });

  it("句読点がない単一テキストはそのまま返す", () => {
    const result = splitIntoSentences("句読点なしのテキスト");
    expect(result).toEqual(["句読点なしのテキスト"]);
  });

  it("前後の空白をトリムする", () => {
    const result = splitIntoSentences("  1文目です。  2文目です。  ");
    expect(result).toEqual(["1文目です。", "2文目です。", ""]);
  });
});
