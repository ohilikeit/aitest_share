const { isValidFileExtension } = require('../../src/services/validation');

describe('파일 검증 로직 단위 테스트', () => {
  describe('isValidFileExtension 함수', () => {
    describe('허용된 파일 확장자 테스트', () => {
      test('PDF 파일은 유효해야 함', () => {
        expect(isValidFileExtension('document.pdf')).toBe(true);
        expect(isValidFileExtension('resume.PDF')).toBe(true);
        expect(isValidFileExtension('file.Pdf')).toBe(true);
        expect(isValidFileExtension('test.pDf')).toBe(true);
      });

      test('DOC 파일은 유효해야 함', () => {
        expect(isValidFileExtension('document.doc')).toBe(true);
        expect(isValidFileExtension('resume.DOC')).toBe(true);
        expect(isValidFileExtension('file.Doc')).toBe(true);
        expect(isValidFileExtension('test.dOc')).toBe(true);
      });

      test('DOCX 파일은 유효해야 함', () => {
        expect(isValidFileExtension('document.docx')).toBe(true);
        expect(isValidFileExtension('resume.DOCX')).toBe(true);
        expect(isValidFileExtension('file.Docx')).toBe(true);
        expect(isValidFileExtension('test.dOcX')).toBe(true);
      });

      test('TXT 파일은 유효해야 함', () => {
        expect(isValidFileExtension('document.txt')).toBe(true);
        expect(isValidFileExtension('resume.TXT')).toBe(true);
        expect(isValidFileExtension('file.Txt')).toBe(true);
        expect(isValidFileExtension('test.tXt')).toBe(true);
      });
    });

    describe('허용되지 않은 파일 확장자 테스트', () => {
      test('이미지 파일은 유효하지 않아야 함', () => {
        expect(isValidFileExtension('image.jpg')).toBe(false);
        expect(isValidFileExtension('photo.jpeg')).toBe(false);
        expect(isValidFileExtension('picture.png')).toBe(false);
        expect(isValidFileExtension('graphic.gif')).toBe(false);
        expect(isValidFileExtension('icon.bmp')).toBe(false);
        expect(isValidFileExtension('logo.svg')).toBe(false);
      });

      test('압축 파일은 유효하지 않아야 함', () => {
        expect(isValidFileExtension('archive.zip')).toBe(false);
        expect(isValidFileExtension('backup.rar')).toBe(false);
        expect(isValidFileExtension('data.7z')).toBe(false);
        expect(isValidFileExtension('files.tar')).toBe(false);
        expect(isValidFileExtension('bundle.tar.gz')).toBe(false);
      });

      test('실행 파일은 유효하지 않아야 함', () => {
        expect(isValidFileExtension('program.exe')).toBe(false);
        expect(isValidFileExtension('installer.msi')).toBe(false);
        expect(isValidFileExtension('script.bat')).toBe(false);
        expect(isValidFileExtension('command.sh')).toBe(false);
      });

      test('기타 파일 형식은 유효하지 않아야 함', () => {
        expect(isValidFileExtension('spreadsheet.xlsx')).toBe(false);
        expect(isValidFileExtension('presentation.pptx')).toBe(false);
        expect(isValidFileExtension('video.mp4')).toBe(false);
        expect(isValidFileExtension('audio.mp3')).toBe(false);
        expect(isValidFileExtension('code.js')).toBe(false);
        expect(isValidFileExtension('style.css')).toBe(false);
        expect(isValidFileExtension('markup.html')).toBe(false);
      });
    });

    describe('엣지 케이스 테스트', () => {
      test('파일명이 null이면 false를 반환해야 함', () => {
        expect(isValidFileExtension(null)).toBe(false);
      });

      test('파일명이 undefined이면 false를 반환해야 함', () => {
        expect(isValidFileExtension(undefined)).toBe(false);
      });

      test('파일명이 빈 문자열이면 false를 반환해야 함', () => {
        expect(isValidFileExtension('')).toBe(false);
      });

      test('파일명이 문자열이 아니면 false를 반환해야 함', () => {
        expect(isValidFileExtension(123)).toBe(false);
        expect(isValidFileExtension({})).toBe(false);
        expect(isValidFileExtension([])).toBe(false);
        expect(isValidFileExtension(true)).toBe(false);
      });

      test('확장자가 없는 파일명은 false를 반환해야 함', () => {
        expect(isValidFileExtension('filename')).toBe(false);
        expect(isValidFileExtension('noextension')).toBe(false);
        expect(isValidFileExtension('file.')).toBe(false);
      });

      test('점으로 시작하는 파일명은 false를 반환해야 함', () => {
        expect(isValidFileExtension('.pdf')).toBe(false);
        expect(isValidFileExtension('.doc')).toBe(false);
        expect(isValidFileExtension('.hidden')).toBe(false);
      });

      test('여러 점이 있는 파일명은 마지막 확장자를 확인해야 함', () => {
        expect(isValidFileExtension('file.backup.pdf')).toBe(true);
        expect(isValidFileExtension('document.old.doc')).toBe(true);
        expect(isValidFileExtension('resume.final.docx')).toBe(true);
        expect(isValidFileExtension('notes.draft.txt')).toBe(true);
        expect(isValidFileExtension('file.backup.jpg')).toBe(false);
      });

      test('공백이 포함된 파일명도 정상 처리해야 함', () => {
        expect(isValidFileExtension('my resume.pdf')).toBe(true);
        expect(isValidFileExtension('cover letter.docx')).toBe(true);
        expect(isValidFileExtension('portfolio 2024.doc')).toBe(true);
        expect(isValidFileExtension('notes and thoughts.txt')).toBe(true);
      });

      test('특수 문자가 포함된 파일명도 정상 처리해야 함', () => {
        expect(isValidFileExtension('resume-2024.pdf')).toBe(true);
        expect(isValidFileExtension('cover_letter.docx')).toBe(true);
        expect(isValidFileExtension('portfolio(v2).doc')).toBe(true);
        expect(isValidFileExtension('notes[final].txt')).toBe(true);
        expect(isValidFileExtension('file@special#chars.pdf')).toBe(true);
      });

      test('한글 파일명도 정상 처리해야 함', () => {
        expect(isValidFileExtension('이력서.pdf')).toBe(true);
        expect(isValidFileExtension('자기소개서.docx')).toBe(true);
        expect(isValidFileExtension('포트폴리오.doc')).toBe(true);
        expect(isValidFileExtension('메모.txt')).toBe(true);
        expect(isValidFileExtension('사진.jpg')).toBe(false);
      });

      test('매우 긴 파일명도 정상 처리해야 함', () => {
        const longFilename = 'a'.repeat(200) + '.pdf';
        expect(isValidFileExtension(longFilename)).toBe(true);
        
        const longInvalidFilename = 'a'.repeat(200) + '.jpg';
        expect(isValidFileExtension(longInvalidFilename)).toBe(false);
      });

      test('대소문자 혼합 확장자도 정상 처리해야 함', () => {
        expect(isValidFileExtension('file.PdF')).toBe(true);
        expect(isValidFileExtension('file.DoC')).toBe(true);
        expect(isValidFileExtension('file.DoCx')).toBe(true);
        expect(isValidFileExtension('file.TxT')).toBe(true);
      });
    });

    describe('성능 테스트', () => {
      test('대량의 파일명 검증이 빠르게 처리되어야 함', () => {
        const testFiles = [
          'file1.pdf', 'file2.doc', 'file3.docx', 'file4.txt',
          'file5.jpg', 'file6.png', 'file7.zip', 'file8.exe',
          'file9.xlsx', 'file10.mp4', 'file11.mp3', 'file12.html'
        ];

        const startTime = Date.now();
        
        // 1000번 반복하여 성능 테스트
        for (let i = 0; i < 1000; i++) {
          testFiles.forEach(filename => {
            isValidFileExtension(filename);
          });
        }
        
        const endTime = Date.now();
        const executionTime = endTime - startTime;
        
        // 1초 이내에 완료되어야 함
        expect(executionTime).toBeLessThan(1000);
      });
    });

    describe('보안 테스트', () => {
      test('경로 조작 시도는 확장자만 검증해야 함', () => {
        expect(isValidFileExtension('../malicious.pdf')).toBe(true);
        expect(isValidFileExtension('..\\malicious.pdf')).toBe(true);
        expect(isValidFileExtension('/etc/passwd.pdf')).toBe(true);
        expect(isValidFileExtension('C:\\Windows\\System32\\file.pdf')).toBe(true);
      });

      test('스크립트 주입 시도는 확장자만 검증해야 함', () => {
        expect(isValidFileExtension('file.pdf<script>alert("xss")</script>')).toBe(false);
        expect(isValidFileExtension('file.doc; rm -rf /')).toBe(false);
        expect(isValidFileExtension('file.docx | cat /etc/passwd')).toBe(false);
      });
    });
  });
});
