function viewLocals(appName) {
  return function attachViewLocals(req, res, next) {
    res.locals.appName = appName;
    res.locals.currentUser = req.session.user || null;
    res.locals.currentPath = req.path;
    res.locals.flash = req.session.flash || null;
    res.locals.formatDate = function formatDate(value, options = {}) {
      if (!value) return '-';

      return new Intl.DateTimeFormat('id-ID', {
        dateStyle: options.dateStyle || 'medium',
        timeStyle: options.timeStyle,
        timeZone: 'Asia/Jakarta'
      }).format(new Date(value));
    };

    delete req.session.flash;

    req.flash = function flash(type, message) {
      req.session.flash = {
        type,
        message
      };
    };

    next();
  };
}

module.exports = viewLocals;
