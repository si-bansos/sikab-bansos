export const exportToWord = (htmlContent: string, filename: string = 'document.doc') => {
  const preHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Export HTML To Doc</title></head><body>`;
  const postHtml = "</body></html>";
  const html = preHtml + htmlContent + postHtml;

  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword'
  });
  
  // Create download link element
  const downloadLink = document.createElement("a");
  document.body.appendChild(downloadLink);
  
  const nav = window.navigator as any;
  if (nav.msSaveOrOpenBlob) {
    nav.msSaveOrOpenBlob(blob, filename);
  } else {
    // Create a link to the file
    const url = URL.createObjectURL(blob);
    downloadLink.href = url;
    downloadLink.download = filename;
    downloadLink.click();
    URL.revokeObjectURL(url);
  }
  
  document.body.removeChild(downloadLink);
};
