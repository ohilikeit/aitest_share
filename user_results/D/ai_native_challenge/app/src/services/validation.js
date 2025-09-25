const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.txt'];

function isValidFileExtension(filename) {
    if (!filename || typeof filename !== 'string') {
        return false;
    }
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1) return false;
    
    const extension = filename.substring(lastDotIndex);
    return ALLOWED_EXTENSIONS.includes(extension);
}

module.exports = {
    isValidFileExtension
};
